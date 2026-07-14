import { GoogleGenerativeAI, Schema, SchemaType, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { GoogleAIFileManager } from "@google/generative-ai/server";
import { TranscriptionSegment } from "./groq";

export interface Paragraph {
  speaker: string;
  text: string;
  timestamp: string;
  timeSeconds: number;
}

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  deadline?: string;
  assignee?: string;
}

export interface DetectedEntities {
  companies: string[];
  people: string[];
  locations: string[];
  contacts?: string[];
}

export interface GeminiAnalysisResult {
  paragraphs: Paragraph[];
  insights: {
    summary: string;
    topics: string[];
    nextSteps: string[];
    tasks: TaskItem[];
    entities: DetectedEntities;
  };
}

export async function processTextWithGemini(
  transcriptionSegments: TranscriptionSegment[],
  fileName: string,
  apiKey: string | undefined,
  audioFilePath: string
): Promise<GeminiAnalysisResult> {
  if (!apiKey) {
    throw new Error("No hay Gemini API Key configurada para los insights.");
  }

  const fileManager = new GoogleAIFileManager(apiKey);
  let uploadResult;

  try {
    console.log("Iniciando análisis Multimodal (Audio+Texto) con Gemini...");
    
    // 1. Upload audio to Gemini
    console.log("Subiendo audio a Google AI Studio...");
    uploadResult = await fileManager.uploadFile(audioFilePath, {
      mimeType: "audio/mp3",
      displayName: fileName,
    });
    console.log(`Audio subido: ${uploadResult.file.uri}`);

    const schema: Schema = {
      type: SchemaType.OBJECT,
      properties: {
        changes: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: {
              s: { type: SchemaType.STRING },
              id: { type: SchemaType.INTEGER }
            },
            required: ["s", "id"]
          }
        },
        insights: {
          type: SchemaType.OBJECT,
          properties: {
            summary: { type: SchemaType.STRING },
            topics: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            nextSteps: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            tasks: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  id: { type: SchemaType.STRING },
                  text: { type: SchemaType.STRING },
                  completed: { type: SchemaType.BOOLEAN },
                  deadline: { type: SchemaType.STRING },
                  assignee: { type: SchemaType.STRING }
                },
                required: ["id", "text", "completed"]
              }
            },
            entities: {
              type: SchemaType.OBJECT,
              properties: {
                companies: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
                people: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
                locations: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
                contacts: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
              },
              required: ["companies", "people", "locations", "contacts"]
            }
          },
          required: ["summary", "topics", "nextSteps", "tasks", "entities"]
        }
      },
      required: ["changes", "insights"]
    };

    const safetySettings = [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      },
    ];

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ 
      model: "gemini-flash-latest",
      safetySettings,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192,
      }
    });

    const segmentsJson = JSON.stringify(transcriptionSegments.map(s => ({
        id: s.id,
        text: s.text.trim()
    })));

    const prompt = `
      Eres un perito forense de audio trabajando en una transcripción legal CRÍTICA.
      Te he proporcionado el ARCHIVO DE AUDIO ORIGINAL de la audiencia y su transcripción exacta por Whisper.
      
      TU TAREA PRINCIPAL:
      1. ESCUCHA TODO el audio atentamente.
      2. Mapea CRONOLÓGICAMENTE los CAMBIOS de locutor, desde el segmento 0 HASTA EL ÚLTIMO SEGMENTO del archivo.
      3. IMPORTANTE: Solo debes registrar el ID del segmento de Whisper donde un NUEVO locutor empieza a hablar. 
      4. ¡PROHIBIDO RESUMIR O SALTAR PARTES! Analiza exhaustivamente todo el tiempo del audio. Si la audiencia dura varias horas, DEBES reportar todos los cambios de locutor sin omitir ninguno. Esta es evidencia judicial, la omisión de turnos es inaceptable.
      5. Usa nombres descriptivos (ej. Juez, Abogado, Testigo) en la propiedad "s". Usa "id" para el número del segmento.

      Responde ÚNICAMENTE con un objeto JSON siguiendo esta estructura estricta:
      {
        "changes": [
          {
            "s": "Nombre o Rol (ej. Juez)",
            "id": 0
          },
          {
            "s": "Otro Locutor",
            "id": 6
          }
        ],
        "insights": {
          "summary": "Resumen ejecutivo en español.",
          "topics": ["Temas clave discutidos"],
          "nextSteps": ["Pasos a seguir o acciones"],
          "tasks": [
            {
              "id": "t-1",
              "text": "Descripción de la tarea",
              "completed": false,
              "deadline": "YYYY-MM-DD o null",
              "assignee": "Asignado a, o null"
            }
          ],
          "entities": {
            "companies": ["Empresas"],
            "people": ["Personas"],
            "locations": ["Lugares"],
            "contacts": ["Emails o teléfonos"]
          }
        }
      }

      Aquí están los fragmentos de texto de Whisper correspondientes al audio que estás escuchando:
      
      ${segmentsJson}
    `;

    let result;
    let retries = 3;
    let delay = 3000;
    
    while (retries > 0) {
      try {
        result = await model.generateContent([
          {
            fileData: {
              mimeType: uploadResult.file.mimeType,
              fileUri: uploadResult.file.uri
            }
          },
          { text: prompt }
        ]);
        break;
      } catch (genError: any) {
        if (genError.message && genError.message.includes("503")) {
          retries--;
          if (retries === 0) throw genError;
          console.log(`[Gemini 503 High Demand] Retrying in ${delay/1000}s... (${retries} attempts left)`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // Exponential backoff
        } else {
          throw genError;
        }
      }
    }
    
    if (!result) {
      throw new Error("Failed to generate content after retries.");
    }

    const responseText = result.response.text();
    
    let rawResult;
    try {
      if (!responseText || responseText.trim() === "") {
        console.error("Gemini returned an empty response. Likely due to Safety Filters or Max Tokens cut-off.");
        rawResult = { changes: [{ id: 0, s: "Locutores no identificados (Fallo AI)" }], insights: null };
      } else {
        // Limpiar trailing commas que a veces genera la IA y rompen el JSON.parse
        const cleanedText = responseText.replace(/,\s*([\]}])/g, '$1');
        rawResult = JSON.parse(cleanedText);
      }
    } catch (parseError) {
      console.error("JSON Parse Error. Intentando extraer datos con Regex. Raw length:", responseText.length);
      
      let extractedChanges = [];
      const regex1 = /"id"\s*:\s*(\d+)\s*,\s*"s"\s*:\s*"([^"]+)"/g;
      const regex2 = /"s"\s*:\s*"([^"]+)"\s*,\s*"id"\s*:\s*(\d+)/g;
      
      let match;
      while ((match = regex1.exec(responseText)) !== null) {
        extractedChanges.push({ id: parseInt(match[1]), s: match[2] });
      }
      while ((match = regex2.exec(responseText)) !== null) {
        extractedChanges.push({ s: match[1], id: parseInt(match[2]) });
      }
      
      if (extractedChanges.length > 0) {
        rawResult = { changes: extractedChanges, insights: {} };
      } else {
        throw parseError; // Falla si ni siquiera el Regex pudo rescatar datos
      }
    }

    // Reconstruct paragraphs from chronological changes
    const paragraphs: Paragraph[] = [];
    
    if (rawResult.changes && rawResult.changes.length > 0) {
      // Sort changes by id ascending just in case
      const changes = rawResult.changes.sort((a: any, b: any) => a.id - b.id);
      
      for (let i = 0; i < changes.length; i++) {
        const startId = changes[i].id;
        const endId = (i + 1 < changes.length) ? changes[i+1].id - 1 : transcriptionSegments[transcriptionSegments.length - 1].id;
        
        if (typeof startId !== 'number') continue;
        
        const matchedSegments = transcriptionSegments.filter(s => s.id >= startId && s.id <= endId);
        if (matchedSegments.length === 0) continue;
        
        const text = matchedSegments.map(s => s.text).join(" ");
        const startSec = matchedSegments[0].start;
        const endSec = matchedSegments[matchedSegments.length - 1].end;
        
        // Format timestamp HH:MM:SS - HH:MM:SS
        const formatTime = (totalSeconds: number) => {
          const h = Math.floor(totalSeconds / 3600);
          const m = Math.floor((totalSeconds % 3600) / 60);
          const s = Math.floor(totalSeconds % 60);
          return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
        };
        
        paragraphs.push({
          speaker: changes[i].s || "Desconocido",
          text: text.trim(),
          timestamp: formatTime(startSec) + " - " + formatTime(endSec),
          timeSeconds: Math.floor(startSec)
        });
      }
    }

    const parsedResult: GeminiAnalysisResult = {
      paragraphs: paragraphs.length > 0 ? paragraphs : [{
        speaker: "Desconocido",
        text: transcriptionSegments.map(s => s.text).join(" "),
        timestamp: "00:00:00",
        timeSeconds: 0
      }],
      insights: rawResult.insights
    };
    
    console.log("Análisis Multimodal de Gemini completado y mapeado.");
    return parsedResult;
  } catch (error: any) {
    console.error("Gemini API call failed:", error);
    throw new Error(error.message || "Fallo en la comunicación con Gemini API para Insights");
  } finally {
    // Delete file from Google to save space
    if (uploadResult?.file?.name) {
      try {
        console.log(`Eliminando archivo temporal de Google: ${uploadResult.file.name}`);
        await fileManager.deleteFile(uploadResult.file.name);
      } catch (e) {
        console.error("Error al borrar el archivo en Google:", e);
      }
    }
  }
}
