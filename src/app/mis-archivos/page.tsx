"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  AudioLines, Home, FileText, BarChart2, User, Search, Bell, 
  MoreVertical, FileAudio, FileVideo, CheckCircle2, Loader2, Trash2, Edit3, Eye
} from "lucide-react";
import { getTranscripts, deleteTranscript, TranscriptionRecord } from "@/utils/db";

export default function MisArchivosPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email: string; name: string; role?: string } | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptionRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("castor_user");
    if (!savedUser) {
      router.push("/");
      return;
    }
    setUser(JSON.parse(savedUser));
    setTranscripts(getTranscripts());
  }, [router]);

  const refreshData = () => {
    setTranscripts(getTranscripts());
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteTranscript(id);
    refreshData();
    setActiveDropdown(null);
  };

  const filteredTranscripts = transcripts.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="bg-surface text-on-surface min-h-screen pb-24 md:pb-0 font-inter">
      {/* Top Navigation Bar */}
      <header className="bg-surface border-b border-border-subtle w-full flex justify-between items-center px-margin-mobile md:px-margin-desktop py-stack-sm max-w-container-max mx-auto h-16 sticky top-0 z-50">
        <div className="flex items-center gap-2 text-primary font-bold text-xl md:text-2xl tracking-tight">
          <AudioLines className="h-7 w-7" />
          <span>CASTOR</span>
        </div>

        <div className="flex items-center gap-4 flex-1 max-w-md mx-8 relative">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-on-surface-variant" />
          <input
            type="text"
            placeholder="Buscar en tus archivos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container border border-border-subtle rounded-lg pl-10 pr-4 py-1.5 text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          />
        </div>

        <div className="flex items-center gap-4">
          <Bell className="h-6 w-6 text-on-surface-variant cursor-pointer hover:opacity-80 transition-opacity hidden md:block" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full border border-border-subtle bg-primary/10 flex items-center justify-center font-bold text-primary">
              {user.name.charAt(0)}
            </div>
            <span className="font-label-md text-label-md text-on-surface font-semibold hidden md:inline">{user.name}</span>
          </div>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="max-w-container-max mx-auto md:flex">
        {/* Navigation Sidebar */}
        <aside className="hidden md:flex flex-col w-[240px] bg-surface h-[calc(100vh-64px)] border-r border-border-subtle p-stack-md sticky top-16 shrink-0 justify-between">
          <nav className="flex flex-col gap-2">
            <Link 
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors font-body-md text-body-md"
            >
              <Home className="h-5 w-5" />
              <span>Inicio</span>
            </Link>
            <Link 
              href="/mis-archivos"
              className="flex items-center gap-3 px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-container font-body-md text-body-md font-semibold"
            >
              <FileText className="h-5 w-5" />
              <span>Mis Archivos</span>
            </Link>
            <button 
              onClick={() => {
                const firstCompleted = transcripts.find(t => t.status === "completed");
                if (firstCompleted) router.push(`/insights/${firstCompleted.id}`);
              }}
              className="flex items-center gap-3 px-4 py-2 w-full text-left rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors font-body-md text-body-md"
            >
              <BarChart2 className="h-5 w-5" />
              <span>IA Insights</span>
            </button>
            {user?.role === 'admin' && (
              <Link 
                href="/admin"
                className="flex items-center gap-3 px-4 py-2 mt-4 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors font-body-md text-body-md font-semibold border border-indigo-200"
              >
                <User className="h-5 w-5" />
                <span>Administración</span>
              </Link>
            )}
          </nav>
          
          <button 
            onClick={() => {
              localStorage.removeItem("castor_user");
              router.push("/");
            }}
            className="flex items-center gap-3 px-4 py-2 w-full text-left rounded-lg text-error hover:bg-error/5 transition-colors font-body-md text-body-md"
          >
            <User className="h-5 w-5" />
            <span>Cerrar sesión</span>
          </button>
        </aside>

        {/* Workspace Body */}
        <main className="flex-1 p-margin-mobile md:p-margin-desktop">
          <div className="mb-8">
            <h1 className="font-title-md text-headline-lg font-bold text-on-surface mb-2">Mis Archivos</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">Historial completo de todas tus transcripciones.</p>
          </div>

          <div className="flex justify-between items-end mb-4">
            <span className="font-label-md text-label-md text-on-surface-variant font-mono">Total: {filteredTranscripts.length} archivos</span>
          </div>

          <div className="bg-border-subtle rounded-xl flex flex-col gap-[1px] border border-border-subtle shadow-sm bg-border-subtle">
            {filteredTranscripts.length === 0 ? (
              <div className="bg-surface-container-lowest p-12 text-center flex flex-col items-center justify-center text-on-surface-variant">
                <AudioLines className="h-12 w-12 text-outline mb-4 opacity-50" />
                <p className="font-body-lg text-body-lg font-medium text-on-surface">No se encontraron archivos</p>
                <p className="font-body-md text-body-md mt-1">Sube tu primer archivo de audio o video para comenzar.</p>
              </div>
            ) : (
              filteredTranscripts.map((t) => {
                const isVideo = t.name.match(/\.(mp4|mov|avi|mkv|webm|mpeg)$/i);
                
                return (
                  <div 
                    key={t.id} 
                    onClick={() => {
                      if (t.status === "completed") {
                        router.push(`/editor/${t.id}`);
                      } else {
                        router.push("/upload");
                      }
                    }}
                    className="bg-surface-container-lowest p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors group cursor-pointer first:rounded-t-xl last:rounded-b-xl"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0">
                        {isVideo ? (
                          <FileVideo className="h-5 w-5 text-secondary" />
                        ) : (
                          <FileAudio className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-body-lg text-body-md md:text-body-lg font-semibold truncate text-on-surface group-hover:text-primary transition-colors">
                          {t.name}
                        </span>
                        <div className="flex items-center gap-2 mt-1 font-body-md text-body-md text-on-surface-variant text-[12px] flex-wrap">
                          <span>{new Date(t.date).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}</span>
                          <span>•</span>
                          <span>{t.duration}</span>
                          <span>•</span>
                          <span>{t.language}</span>
                          <span>•</span>
                          <span>{t.fileSize}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 shrink-0" onClick={e => e.stopPropagation()}>
                      <div className="hidden md:flex items-center min-w-[140px] justify-end">
                        {t.status === "completed" ? (
                          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-green-50 text-success-green font-label-md text-[12px] border border-green-100 font-semibold">
                            <CheckCircle2 className="h-4.5 w-4.5" />
                            <span>Completado</span>
                          </div>
                        ) : t.status === "failed" ? (
                          <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 text-error font-label-md text-[12px] border border-red-100 font-semibold">
                            <span>Falló</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end w-full">
                            <span className="font-label-md text-[12px] text-processing-amber mb-1 flex items-center gap-1 font-semibold">
                              <Loader2 className="h-3 w-3 animate-spin" /> Procesando {t.progress}%
                            </span>
                            <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden">
                              <div 
                                className="bg-processing-amber h-1 rounded-full progress-shimmer"
                                style={{ width: `${t.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Dropdown Menu Container */}
                      <div className="relative">
                        <button 
                          onClick={() => setActiveDropdown(activeDropdown === t.id ? null : t.id)}
                          className="text-on-surface-variant hover:text-on-surface p-1.5 rounded-lg hover:bg-surface-container transition-colors"
                        >
                          <MoreVertical className="h-5 w-5" />
                        </button>
                        
                        {activeDropdown === t.id && (
                          <div className="absolute right-0 mt-2 w-48 bg-surface-container-lowest border border-border-subtle rounded-lg shadow-lg z-20 overflow-hidden font-body-md">
                            {t.status === "completed" && (
                              <>
                                <button 
                                  onClick={() => router.push(`/editor/${t.id}`)}
                                  className="flex items-center gap-2 w-full px-4 py-2 hover:bg-surface-container text-left text-on-surface"
                                >
                                  <Eye className="h-4 w-4" /> Ver Editor
                                </button>
                                <button 
                                  onClick={() => router.push(`/insights/${t.id}`)}
                                  className="flex items-center gap-2 w-full px-4 py-2 hover:bg-surface-container text-left text-on-surface"
                                >
                                  <BarChart2 className="h-4 w-4" /> Ver Insights
                                </button>
                              </>
                            )}
                            <button 
                              onClick={(e) => handleDelete(t.id, e)}
                              className="flex items-center gap-2 w-full px-4 py-2 hover:bg-red-50 text-left text-error border-t border-border-subtle"
                            >
                              <Trash2 className="h-4 w-4" /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
