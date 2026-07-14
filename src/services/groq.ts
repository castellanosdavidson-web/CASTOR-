import Groq from "groq-sdk";
import fs from "fs";
import path from "path";
import os from "os";
import { v4 as uuidv4 } from "uuid";
import ffmpegStatic from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";

// Configurar el path de ffmpeg embebido
// Evitamos el bug de Next.js Webpack (/ROOT/...) usando process.cwd()
const isWindows = os.platform() === 'win32';
const ffmpegName = isWindows ? 'ffmpeg.exe' : 'ffmpeg';
const absoluteFfmpegPath = path.join(process.cwd(), 'node_modules', 'ffmpeg-static', ffmpegName);

if (fs.existsSync(absoluteFfmpegPath)) {
    ffmpeg.setFfmpegPath(absoluteFfmpegPath);
} else if (ffmpegStatic) {
    ffmpeg.setFfmpegPath(ffmpegStatic);
}

const MAX_FILE_SIZE = 24 * 1024 * 1024; // 24 MB límite seguro (Groq limita a 25MB)

/**
 * Divide un archivo de audio en segmentos de 10 minutos
 */
function splitAudio(inputPath: string, outputDir: string, segmentTime: number = 600): Promise<string[]> {
    return new Promise((resolve, reject) => {
        const outputPattern = path.join(outputDir, 'chunk-%03d.mp3');
        
        ffmpeg(inputPath)
            .outputOptions([
                '-f segment',
                `-segment_time ${segmentTime}`,
                '-c copy' // Copia directa sin recodificar (super rápido)
            ])
            .output(outputPattern)
            .on('end', () => {
                const files = fs.readdirSync(outputDir)
                                .filter(f => f.startsWith('chunk-') && f.endsWith('.mp3'))
                                .sort();
                resolve(files.map(f => path.join(outputDir, f)));
            })
            .on('error', (err) => {
                console.error("FFmpeg split error:", err);
                reject(err);
            })
            .run();
    });
}

export interface TranscriptionSegment {
    id: number;
    start: number;
    end: number;
    text: string;
}

export async function transcribeAudioWithGroq(filePath: string, groqApiKey: string): Promise<TranscriptionSegment[]> {
    const groq = new Groq({ apiKey: groqApiKey });
    const stats = fs.statSync(filePath);

    // Si el archivo es menor a 24MB, lo mandamos directo
    if (stats.size <= MAX_FILE_SIZE) {
        return await sendToGroq(filePath, groq);
    }

    // Si es más grande, debemos hacer chunking
    console.log(`El archivo pesa ${(stats.size / (1024*1024)).toFixed(2)} MB. Iniciando división (Chunking)...`);
    
    // Crear carpeta temporal única para los chunks
    const chunkDir = path.join(os.tmpdir(), `chunks-${uuidv4()}`);
    fs.mkdirSync(chunkDir, { recursive: true });

    try {
        // Dividir el archivo en segmentos de 10 minutos
        const chunks = await splitAudio(filePath, chunkDir, 600);
        console.log(`Archivo dividido en ${chunks.length} segmentos. Transcribiendo...`);

        let allSegments: TranscriptionSegment[] = [];

        // Transcribir secuencialmente para evitar Rate Limits de la API gratuita
        for (let i = 0; i < chunks.length; i++) {
            console.log(`Transcribiendo segmento ${i + 1} de ${chunks.length}...`);
            const chunkSegments = await sendToGroq(chunks[i], groq);
            
            // Ajustar los tiempos según el chunk (cada chunk dura 600 segundos)
            const timeOffset = i * 600;
            const adjustedSegments = chunkSegments.map((seg, idx) => ({
                id: allSegments.length + idx,
                start: seg.start + timeOffset,
                end: seg.end + timeOffset,
                text: seg.text
            }));

            allSegments = allSegments.concat(adjustedSegments);
        }

        console.log("Todos los segmentos transcritos exitosamente.");
        return allSegments;

    } finally {
        // Limpiar carpeta de chunks
        try {
            fs.rmSync(chunkDir, { recursive: true, force: true });
        } catch (e) {
            console.error("Error limpiando carpeta de chunks:", e);
        }
    }
}

async function sendToGroq(filePath: string, groq: Groq): Promise<TranscriptionSegment[]> {
    try {
        console.log(`Subiendo archivo a Groq (Whisper Large V3): ${filePath}`);
        const transcription: any = await groq.audio.transcriptions.create({
          file: fs.createReadStream(filePath),
          model: "whisper-large-v3",
          response_format: "verbose_json",
          language: "es",
          timestamp_granularities: ["segment"],
        });
        
        // Si por alguna razón no devuelve segmentos, simulamos uno con el texto completo
        if (!transcription.segments || transcription.segments.length === 0) {
            return [{
                id: 0,
                start: 0,
                end: 0,
                text: transcription.text
            }];
        }

        return transcription.segments as TranscriptionSegment[];
    } catch (error: any) {
        console.error("Groq API call failed:", error);
        throw new Error(error.message || "Fallo en la comunicación con Groq API");
    }
}
