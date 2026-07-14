"use client";
import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getTranscripts, updateTranscript } from '@/utils/db';
import { exportToDocx, exportToMarkdown, exportToSRT, exportToVTT } from '@/utils/export';
import { X, Save, Loader2, Download, FileText, FileDown, Clapperboard, PlayCircle } from 'lucide-react';

// Simple editor for a transcription record
export default function EditorPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };
  const [record, setRecord] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeCursor, setActiveCursor] = useState<{index: number, pos: number} | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = React.useRef<HTMLAudioElement>(null);

  const renderHighlightedText = (paraText: string) => {
    if (!record?.segments || record.segments.length === 0) return paraText;
    
    // Groq Whisper returns timestamps in seconds as floats
    const currentSegment = record.segments.find((s: any) => s.start <= currentTime && s.end >= currentTime);
    if (!currentSegment) return paraText;

    const segmentText = currentSegment.text.trim();
    if (!segmentText) return paraText;

    const matchIndex = paraText.indexOf(segmentText);
    if (matchIndex === -1) return paraText;

    const textBefore = paraText.substring(0, matchIndex);
    const highlightedText = paraText.substring(matchIndex, matchIndex + segmentText.length);
    const textAfter = paraText.substring(matchIndex + segmentText.length);

    return (
      <>
        {textBefore}
        <mark className="bg-yellow-300/80 text-transparent rounded">{highlightedText}</mark>
        {textAfter}
      </>
    );
  };

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>, idx: number) => {
    const ghost = document.getElementById(`ghost-${idx}`);
    if (ghost) ghost.scrollTop = e.currentTarget.scrollTop;
  };

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
  };

  const handleClaqueta = () => {
    if (!audioRef.current && !record) return;
    const currentTime = audioRef.current ? audioRef.current.currentTime : 0;
    const timestamp = formatTime(currentTime);

    if (activeCursor && activeCursor.pos > 0) {
      const { index, pos } = activeCursor;
      const currentText = record.paragraphs[index].text;
      
      // Cut text
      const firstHalf = currentText.substring(0, pos).trim();
      const secondHalf = currentText.substring(pos).trim();

      const newParagraphs = [...record.paragraphs];
      newParagraphs[index] = { ...newParagraphs[index], text: firstHalf };
      newParagraphs.splice(index + 1, 0, {
        speaker: "Locutor Nuevo",
        text: secondHalf,
        timestamp: timestamp + " - ...",
        timeSeconds: Math.floor(currentTime)
      });

      setRecord({ ...record, paragraphs: newParagraphs });
      setActiveCursor(null);
    } else {
      // Append at the end if no text is selected
      const newParagraphs = [...record.paragraphs, {
        speaker: "Locutor Nuevo",
        text: "",
        timestamp: timestamp + " - ...",
        timeSeconds: Math.floor(currentTime)
      }];
      setRecord({ ...record, paragraphs: newParagraphs });
    }
  };

  useEffect(() => {
    const transcripts = getTranscripts();
    const found = transcripts.find((r) => r.id === id);
    if (found) setRecord({ ...found });
    else router.push('/dashboard');
  }, [id, router]);

  const handleParagraphChange = (index: number, field: 'speaker' | 'text', value: string) => {
    if (!record) return;
    const newParagraphs = [...record.paragraphs];
    newParagraphs[index] = { ...newParagraphs[index], [field]: value };
    setRecord({ ...record, paragraphs: newParagraphs });
  };

  const saveChanges = async () => {
    if (!record) return;
    setIsSaving(true);
    // In a real app, would call backend; here update local storage
    updateTranscript(record);
    setIsSaving(false);
    router.push(`/editor/${record.id}`);
  };

  if (!record) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4">
      <div className="w-full max-w-4xl bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-gray-800">Editor de Transcripción</h1>
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-600">{record.name} • {record.duration}</p>
          <div className="flex space-x-2">
             <button onClick={() => exportToDocx(record)} className="text-xs flex items-center px-2 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100">
                <FileText size={14} className="mr-1" /> DOCX
             </button>
             <button onClick={() => exportToMarkdown(record)} className="text-xs flex items-center px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200">
                <FileDown size={14} className="mr-1" /> MD
             </button>
             <button onClick={() => exportToSRT(record)} className="text-xs flex items-center px-2 py-1 bg-green-50 text-green-700 rounded hover:bg-green-100">
                <Download size={14} className="mr-1" /> SRT
             </button>
             <button onClick={() => exportToVTT(record)} className="text-xs flex items-center px-2 py-1 bg-purple-50 text-purple-700 rounded hover:bg-purple-100">
                <Download size={14} className="mr-1" /> VTT
             </button>
          </div>
        </div>
        
        {/* Reproductor de Audio y Claqueta */}
        <div className="bg-slate-900 rounded-lg p-4 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-4 z-10 shadow-lg">
          <div className="flex-1 w-full">
            {record.audioUrl ? (
              <audio 
                ref={audioRef} 
                controls 
                className="w-full h-10" 
                src={record.audioUrl} 
                controlsList="nodownload"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              />
            ) : (
              <p className="text-slate-400 text-sm flex items-center"><PlayCircle size={16} className="mr-2"/> Audio no disponible para esta transcripción (solo nuevas)</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-800 rounded-lg px-3 py-2 text-white border border-slate-700">
              <span className="text-xs text-slate-400 mr-2 font-semibold">Velocidad:</span>
              <select
                value={playbackRate}
                onChange={(e) => {
                  const rate = parseFloat(e.target.value);
                  setPlaybackRate(rate);
                  if (audioRef.current) audioRef.current.playbackRate = rate;
                }}
                className="bg-transparent text-sm font-bold focus:outline-none cursor-pointer appearance-none text-center"
              >
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2x</option>
              </select>
            </div>
            <button 
              onClick={handleClaqueta}
              className="flex items-center px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-lg shadow-md transition-transform active:scale-95 whitespace-nowrap"
            >
              <Clapperboard size={20} className="mr-2 hidden sm:block" />
              Claqueta / Pin
            </button>
          </div>
        </div>

        <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800">
          <strong>💡 Tip de Claqueta:</strong> Reproduce el audio. Pon el cursor de texto exactamente donde alguien nuevo empieza a hablar y presiona el botón rojo "Claqueta / Pin". El texto se dividirá automáticamente y registrará el segundo exacto.
        </div>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pb-20 pr-2">
          {record.paragraphs.map((para: any, idx: number) => (
            <div key={idx} className={`border rounded-lg p-4 transition-colors ${activeCursor?.index === idx ? 'bg-indigo-50 border-indigo-300 shadow-sm' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex items-center space-x-3 mb-3">
                <label className="text-sm font-semibold text-gray-700 w-20">Locutor:</label>
                <input
                  type="text"
                  className={`flex-1 border rounded px-3 py-1.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none ${para.speaker.toLowerCase().includes('desconocido') ? 'bg-red-50 text-red-700 border-red-300' : 'bg-white text-indigo-900 border-gray-300'}`}
                  value={para.speaker}
                  placeholder="Ej. Abogado, Juez..."
                  onChange={(e) => handleParagraphChange(idx, 'speaker', e.target.value)}
                />
                <button
                  onClick={() => {
                    if (audioRef.current && para.timeSeconds !== undefined) {
                      audioRef.current.currentTime = para.timeSeconds;
                      audioRef.current.play();
                    }
                  }}
                  className="bg-slate-200 hover:bg-indigo-100 hover:text-indigo-700 transition-colors text-slate-700 px-3 py-1 rounded text-xs font-mono font-bold tracking-wider flex items-center cursor-pointer"
                  title="Reproducir desde este momento"
                >
                  <PlayCircle size={14} className="mr-1" />
                  {para.timestamp}
                </button>
              </div>
              <div className="relative">
                {/* Ghost Div Highlighter */}
                <div 
                  id={`ghost-${idx}`}
                  className="absolute inset-0 w-full h-32 p-3 text-sm text-transparent leading-relaxed whitespace-pre-wrap break-words pointer-events-none border border-transparent overflow-hidden font-sans"
                  aria-hidden="true"
                >
                  {renderHighlightedText(para.text)}
                </div>
                
                {/* Editable Textarea */}
                <textarea
                  className="relative bg-transparent w-full h-32 border border-gray-300 rounded-lg p-3 text-sm text-gray-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed resize-none font-sans"
                  value={para.text}
                  onChange={(e) => handleParagraphChange(idx, 'text', e.target.value)}
                  onSelect={(e) => setActiveCursor({ index: idx, pos: e.currentTarget.selectionStart })}
                  onKeyUp={(e) => setActiveCursor({ index: idx, pos: e.currentTarget.selectionStart })}
                  onClick={(e) => setActiveCursor({ index: idx, pos: e.currentTarget.selectionStart })}
                  onScroll={(e) => syncScroll(e, idx)}
                  placeholder="Texto de la transcripción..."
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end space-x-3 mt-4">
          <button
            onClick={() => router.back()}
            className="flex items-center px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded"
          >
            <X size={18} className="mr-2" /> Cancelar
          </button>
          <button
            onClick={saveChanges}
            disabled={isSaving}
            className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="animate-spin mr-2" size={18} /> Guardando...
              </>
            ) : (
              <>
                <Save size={18} className="mr-2" /> Guardar Cambios
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
