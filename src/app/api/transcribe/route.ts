import { NextResponse } from 'next/server';
import { processTextWithGemini } from '@/services/gemini';
import { transcribeAudioWithGroq } from '@/services/groq';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';

export const maxDuration = 300; // Allow function to run up to 5 minutes if deployed on Vercel

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const mimeType = formData.get('mimeType') as string;
    const apiKey = formData.get('apiKey') as string;

    if (!file) {
      return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 });
    }

    // Guardar el archivo temporalmente en disco
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Create public/audios directory if it doesn't exist
    const audiosDir = join(process.cwd(), 'public', 'audios');
    await mkdir(audiosDir, { recursive: true });

    const uniqueFileName = `${uuidv4()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = join(audiosDir, uniqueFileName);
    const audioUrl = `/audios/${uniqueFileName}`;
    
    await writeFile(filePath, buffer);

    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      return NextResponse.json({ error: 'Falta la clave de API de Groq en el servidor' }, { status: 500 });
    }

    // 1. Transcribir con Groq
    const transcribedSegments = await transcribeAudioWithGroq(filePath, groqApiKey);

    let result;
    try {
        console.log("Extrayendo insights con Gemini...");
        result = await processTextWithGemini(transcribedSegments, file.name, apiKey, filePath);
    } catch (geminiError: any) {
        console.error("Gemini falló (posible 503 high demand), guardando transcripción sin insights:", geminiError);
        
        const fullText = transcribedSegments.map(s => s.text).join(" ");
        
        // Fallback insights si Gemini falla para no perder la transcripción
        result = {
            paragraphs: [
                {
                    speaker: "Desconocido",
                    text: fullText,
                    timestamp: "00:00:00",
                    timeSeconds: 0
                }
            ],
            insights: {
                summary: "El resumen y la separación por locutores no se pudieron generar porque los servidores de Google Gemini están temporalmente saturados (Error 503). La transcripción base completa se guardó exitosamente.",
                topics: ["Error de Servidor Gemini"],
                nextSteps: ["Generar insights más tarde"],
                tasks: [],
                entities: { companies: [], people: [], locations: [], contacts: [] }
            }
        };
    }
    
    // 3. Ya no eliminamos el archivo porque lo usaremos en el reproductor
    // try {
    //   await unlink(filePath);
    // } catch (e) {
    //   console.error("Error eliminando archivo local:", e);
    // }

    return NextResponse.json({ ...result, audioUrl, segments: transcribedSegments });
  } catch (error) {
    console.error('API /transcribe Error:', error);
    return NextResponse.json(
      { error: 'Error procesando transcripción', details: String(error) },
      { status: 500 }
    );
  }
}
