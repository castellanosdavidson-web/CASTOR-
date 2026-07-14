"use client";
import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, X, CheckCircle, Loader2, FileAudio, FileVideo } from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { addTranscript } from '@/utils/db';

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<{ status: string; percent: number }>({ status: '', percent: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const ffmpegRef = useRef<any>(null);

  // Load ffmpeg on mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      if (!ffmpegRef.current) {
        ffmpegRef.current = new FFmpeg();
      }
      const ffmpeg = ffmpegRef.current;
      if (!ffmpeg.loaded) {
        // Log progress
        ffmpeg.on('progress', ({ progress: p }: any) => {
          setProgress({ status: 'Convirtiendo video a MP3 ligero...', percent: Math.round(p * 100) });
        });
        
        try {
          const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd'
          await ffmpeg.load({
            coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
            wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
          });
        } catch (e) {
          console.error("FFmpeg load failed", e);
        }
      }
    };
    loadFFmpeg();
  }, []);

  const handleFile = (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;
    // We only take the first file for simplicity
    setFile(selectedFiles[0]);
  };

  const fileToBase64 = (fileOrBlob: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(fileOrBlob);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const processFile = async () => {
    if (!file) return;
    setIsProcessing(true);
    
    try {
      let audioBlob: Blob = file;
      let finalFileName = file.name;
      let finalMimeType = file.type;

      // If it's a video or a heavy audio file, convert/compress to a lightweight MP3
      if (file.type.startsWith('video/') || file.type.startsWith('audio/')) {
        setProgress({ status: 'Preparando conversor local...', percent: 0 });
        const ffmpeg = ffmpegRef.current;
        if (!ffmpeg || !ffmpeg.loaded) {
           setProgress({ status: 'Cargando motor FFmpeg...', percent: 0 });
           if (!ffmpeg) ffmpegRef.current = new FFmpeg();
           await ffmpegRef.current.load(); // Ensure it's loaded if the effect failed
        }
        const activeFfmpeg = ffmpegRef.current;

        // Write file to ffmpeg FS
        await activeFfmpeg.writeFile(file.name, await fetchFile(file));
        
        // Execute conversion: extract audio, convert to mp3, 1 channel, 16kbps (ultra lightweight for Groq Whisper, fits ~3.5 hours in 25MB)
        const outputName = file.name.replace(/\.[^/.]+$/, "") + ".mp3";
        setProgress({ status: 'Comprimiendo archivo para la IA...', percent: 0 });
        await activeFfmpeg.exec(['-i', file.name, '-vn', '-ac', '1', '-b:a', '16k', outputName]);
        
        // Read the output
        const data = await activeFfmpeg.readFile(outputName);
        audioBlob = new Blob([data], { type: 'audio/mp3' });
        finalFileName = outputName;
        finalMimeType = 'audio/mp3';
        
        // Clean up memory
        activeFfmpeg.deleteFile(file.name);
        activeFfmpeg.deleteFile(outputName);
      }

      setProgress({ status: 'Preparando envío a Gemini...', percent: 100 });
      
      setProgress({ status: 'Analizando con Gemini 1.5 Flash...', percent: 100 });
      
      const apiKey = localStorage.getItem("castor_gemini_api_key") || "";
      
      const formData = new FormData();
      formData.append('file', audioBlob, finalFileName);
      formData.append('mimeType', finalMimeType);
      formData.append('apiKey', apiKey);

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Error del servidor: ${response.statusText}`);
      }

      const result = await response.json();
      
      // Construct a valid TranscriptionRecord
      const record = {
        id: `tx-${Date.now()}`,
        name: finalFileName,
        date: new Date().toISOString(),
        language: "Detectado por Gemini",
        duration: "Calculada",
        durationSeconds: 0, // Placeholder
        status: "completed" as const,
        progress: 100,
        fileSize: `${(audioBlob.size / (1024 * 1024)).toFixed(2)} MB`,
        paragraphs: result.paragraphs || [],
        insights: result.insights || null,
        audioUrl: result.audioUrl || null,
        segments: result.segments || null,
      };

      addTranscript(record);
      router.push('/dashboard');
      
    } catch (error) {
      console.error("Error processing file:", error);
      alert("Hubo un error procesando el archivo. Intenta con un archivo más pequeño o revisa la consola.");
    } finally {
      setIsProcessing(false);
      setProgress({ status: '', percent: 0 });
    }
  };

  const isVideo = file?.type.startsWith('video/');

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-8 space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 text-center">Transcribir Archivo</h1>
        
        {!file ? (
          <div
            className="border-4 border-dashed border-indigo-300 rounded-lg p-12 text-center cursor-pointer transition-colors hover:bg-indigo-50"
            onClick={() => document.getElementById('fileInput')?.click()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files);
            }}
            onDragOver={(e) => e.preventDefault()}
          >
            <Upload className="mx-auto text-indigo-600" size={48} />
            <p className="mt-4 text-lg text-gray-600 font-medium">Arrastra y suelta tu MP3 o MP4 aquí</p>
            <p className="mt-1 text-sm text-gray-400">Si subes un video, extraeremos el audio localmente para mayor velocidad</p>
            <input
              id="fileInput"
              type="file"
              className="hidden"
              accept="audio/*,video/*"
              onChange={(e) => handleFile(e.target.files)}
            />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 flex items-center space-x-4">
              <div className="bg-indigo-100 p-3 rounded-full text-indigo-600 shrink-0">
                {isVideo ? <FileVideo size={24} /> : <FileAudio size={24} />}
              </div>
              <div className="flex-1 truncate">
                <p className="text-indigo-900 font-medium truncate">{file.name}</p>
                <p className="text-indigo-600 text-sm">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
              {!isProcessing && (
                <button onClick={() => setFile(null)} className="text-gray-400 hover:text-red-500 transition-colors p-2">
                  <X size={20} />
                </button>
              )}
            </div>

            {isProcessing && progress.status && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium text-gray-600">
                  <span>{progress.status}</span>
                  <span>{progress.percent}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
              </div>
            )}

            <button
              disabled={isProcessing}
              onClick={processFile}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg disabled:opacity-50 flex items-center justify-center transition-colors shadow-sm"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={20} />
                  Procesando...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2" size={20} />
                  Iniciar Transcripción
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
