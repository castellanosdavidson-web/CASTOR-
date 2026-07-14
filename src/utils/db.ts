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

export interface AiInsights {
  summary: string;
  topics: string[];
  nextSteps: string[];
  tasks: TaskItem[];
  entities: DetectedEntities;
}

export interface TranscriptionRecord {
  id: string;
  name: string;
  date: string;
  language: string;
  duration: string;
  durationSeconds: number;
  status: "processing" | "completed" | "failed";
  progress: number;
  fileSize: string;
  paragraphs: Paragraph[];
  insights?: AiInsights;
  audioUrl?: string;
  segments?: any[];
}

export interface UserStats {
  filesCount: number;
  hoursTranscribed: number;
  spaceUsed: string; // e.g. "14.2 GB"
  monthlyConsumption: number; // percentage, e.g. 24
}

// Initial mock data to seed the application
const DEFAULT_TRANSCRIPTS: TranscriptionRecord[] = [
  {
    id: "tx-1",
    name: "Q3_Earnings_Call_Raw.mp3",
    date: "2026-07-08T10:30:00Z",
    language: "Inglés",
    duration: "45:12",
    durationSeconds: 2712,
    status: "completed",
    progress: 100,
    fileSize: "128 MB",
    paragraphs: [
      {
        speaker: "Speaker 1",
        text: "Good morning everyone, thank you for joining. Today we will discuss the Q3 roadmap, specifically focusing on the new infrastructure rollout and how it impacts our delivery timelines. I want to make sure we are all aligned before next week's board meeting.",
        timestamp: "00:00:15",
        timeSeconds: 15
      },
      {
        speaker: "Speaker 2",
        text: "Thanks. I have the data ready from the preliminary testing phase. We saw a 15% reduction in latency across the main nodes. However, there are still some bottlenecks in the European sector that we need to address before a full global push.",
        timestamp: "00:00:45",
        timeSeconds: 45
      },
      {
        speaker: "Speaker 1",
        text: "Right, the European sector. Let's drill into that. Are we talking about database read times or network routing issues? Because if it's routing, we might need to expedite the AWS migration for that specific region.",
        timestamp: "00:01:20",
        timeSeconds: 80
      }
    ],
    insights: {
      summary: "La llamada de resultados del Q3 cubrió la alineación del roadmap técnico, enfocándose en la infraestructura global. Las pruebas preliminares mostraron una reducción del 15% en la latencia, aunque persisten cuellos de botella en la región europea. Se planteó adelantar la migración a AWS en Europa para mitigar problemas de enrutamiento.",
      topics: ["Q3 Roadmap", "Latencia de Nodos", "AWS Europa", "Infraestructura"],
      nextSteps: [
        "Acelerar planificación de migración AWS en Europa.",
        "Reunirse con el equipo de DevOps para revisar latencia de lectura."
      ],
      tasks: [
        { id: "task-1-1", text: "Preparar reporte de latencia para junta directiva", completed: true, assignee: "Alex" },
        { id: "task-1-2", text: "Contactar soporte AWS para optimización europea", completed: false, assignee: "DevOps", deadline: "2026-07-15" }
      ],
      entities: {
        companies: ["AWS", "Acme Corp"],
        people: ["Alex", "Sarah J."],
        locations: ["Europa", "Estados Unidos"],
        contacts: ["devops@castor.ai"]
      }
    }
  },
  {
    id: "tx-2",
    name: "Product_Brainstorm_Session.mp4",
    date: "2026-07-05T14:15:00Z",
    language: "Español",
    duration: "1:12:05",
    durationSeconds: 4325,
    status: "completed",
    progress: 100,
    fileSize: "2.4 GB",
    paragraphs: [
      {
        speaker: "Juan",
        text: "Buenos días. Creo que deberíamos comenzar revisando las propuestas del editor de texto. Los usuarios quieren negrita, cursiva y poder exportar directamente a Word conservando el formato.",
        timestamp: "00:00:10",
        timeSeconds: 10
      },
      {
        speaker: "María",
        text: "Hola Juan. Totalmente de acuerdo. Además, para documentos largos, es vital poder incluir comentarios en la transcripción y buscar palabras clave de forma instantánea.",
        timestamp: "00:00:32",
        timeSeconds: 32
      }
    ],
    insights: {
      summary: "Sesión de lluvia de ideas sobre mejoras al editor de transcripciones. Se priorizó añadir formato de texto (negrita, cursiva, subrayado), soporte de comentarios en línea, búsqueda rápida con timestamps y exportación avanzada a Microsoft Word (.docx).",
      topics: ["Editor Word", "Experiencia de Usuario", "Exportación .docx", "Comentarios"],
      nextSteps: [
        "Diseñar interfaz de barra de herramientas del editor.",
        "Programar utilidad de descarga de Word."
      ],
      tasks: [
        { id: "task-2-1", text: "Crear librería de exportación DOCX con metadatos", completed: false, assignee: "María", deadline: "2026-07-12" },
        { id: "task-2-2", text: "Implementar atajos de teclado para formato", completed: true, assignee: "Juan" }
      ],
      entities: {
        companies: ["Microsoft"],
        people: ["Juan", "María"],
        locations: ["Oficina Principal"],
        contacts: []
      }
    }
  }
];

export function getTranscripts(): TranscriptionRecord[] {
  if (typeof window === "undefined") return DEFAULT_TRANSCRIPTS;
  const data = localStorage.getItem("castor_transcripts");
  if (!data) {
    localStorage.setItem("castor_transcripts", JSON.stringify(DEFAULT_TRANSCRIPTS));
    return DEFAULT_TRANSCRIPTS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_TRANSCRIPTS;
  }
}

export function saveTranscripts(records: TranscriptionRecord[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("castor_transcripts", JSON.stringify(records));
}

export function addTranscript(record: TranscriptionRecord): void {
  const records = getTranscripts();
  records.unshift(record);
  saveTranscripts(records);
}

export function updateTranscript(record: TranscriptionRecord): void {
  const records = getTranscripts();
  const index = records.findIndex((r) => r.id === record.id);
  if (index !== -1) {
    records[index] = record;
    saveTranscripts(records);
  }
}

export function deleteTranscript(id: string): void {
  const records = getTranscripts();
  const filtered = records.filter((r) => r.id !== id);
  saveTranscripts(filtered);
}

export function getUserStats(): UserStats {
  const transcripts = getTranscripts();
  const completed = transcripts.filter((t) => t.status === "completed");
  const totalSeconds = completed.reduce((acc, t) => acc + t.durationSeconds, 0);
  const totalHours = Math.round((totalSeconds / 3600) * 10) / 10;
  
  // Mock storage calculations
  const totalFiles = transcripts.length;
  const spaceUsedGB = (totalFiles * 1.2).toFixed(1); // Mock 1.2 GB per file avg
  const monthlyConsumption = Math.min(100, Math.round((totalHours / 50) * 100)); // Limit 50h

  return {
    filesCount: totalFiles,
    hoursTranscribed: totalHours,
    spaceUsed: `${spaceUsedGB} GB`,
    monthlyConsumption
  };
}
