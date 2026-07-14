"use client";
import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getTranscripts } from '@/utils/db';
import { ArrowLeft, CheckCircle, Loader2, Target, Building2, MapPin, Users, Mail } from 'lucide-react';

export default function InsightsPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };
  const [record, setRecord] = useState<any>(null);
  const [allRecords, setAllRecords] = useState<any[]>([]);

  useEffect(() => {
    const transcripts = getTranscripts();
    const completedTranscripts = transcripts.filter(t => t.status === "completed");
    setAllRecords(completedTranscripts);
    
    const found = transcripts.find((r) => r.id === id);
    if (found) setRecord({ ...found });
    else router.push('/dashboard');
  }, [id, router]);

  if (!record) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
      </div>
    );
  }

  const { insights } = record;

  if (!insights) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center p-8">
        <div className="w-full max-w-4xl bg-white rounded-xl shadow p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">No hay insights disponibles</h1>
          <p className="text-gray-600 mb-6">Esta transcripción aún no ha sido analizada o no se generaron insights.</p>
          <button
            onClick={() => router.back()}
            className="flex items-center mx-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded"
          >
            <ArrowLeft size={18} className="mr-2" /> Volver
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between bg-white rounded-xl shadow p-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">Análisis Inteligente</h1>
            <div className="mt-2 w-full max-w-md">
              <select 
                value={record.id}
                onChange={(e) => {
                  const newId = e.target.value;
                  router.push(`/insights/${newId}`);
                }}
                className="w-full bg-gray-50 border border-gray-300 text-gray-700 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-medium"
              >
                {allRecords.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={() => router.back()}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg shadow-sm whitespace-nowrap"
          >
            <ArrowLeft size={18} className="mr-2" /> Volver
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 flex items-center mb-4">
                <Target className="mr-2 text-indigo-600" /> Resumen Ejecutivo
              </h2>
              <p className="text-gray-700 leading-relaxed bg-indigo-50/50 p-4 rounded-lg border border-indigo-100">
                {insights.summary}
              </p>
            </div>

            {/* Checklist */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 flex items-center mb-4">
                <CheckCircle className="mr-2 text-indigo-600" /> Tareas y Pasos a Seguir
              </h2>
              {insights.tasks && insights.tasks.length > 0 ? (
                <ul className="space-y-3">
                  {insights.tasks.map((task: any) => (
                    <li key={task.id} className="flex items-start bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div className={`mt-1 mr-3 rounded-full p-1 ${task.completed ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                        <CheckCircle size={16} />
                      </div>
                      <div>
                        <p className={`text-gray-800 ${task.completed ? 'line-through opacity-70' : ''}`}>{task.text}</p>
                        {(task.assignee || task.deadline) && (
                          <div className="flex space-x-3 mt-2 text-xs text-gray-500 font-medium">
                            {task.assignee && <span className="bg-white px-2 py-1 rounded shadow-sm">Responsable: {task.assignee}</span>}
                            {task.deadline && <span className="bg-white px-2 py-1 rounded shadow-sm">Fecha: {task.deadline}</span>}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic">No se detectaron tareas.</p>
              )}
            </div>
            
            {/* Next Steps */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Próximos Pasos</h2>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                 {insights.nextSteps?.map((step: string, i: number) => (
                    <li key={i}>{step}</li>
                 ))}
              </ul>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Topics */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Temas Clave</h2>
              <div className="flex flex-wrap gap-2">
                {insights.topics?.map((topic: string, i: number) => (
                  <span key={i} className="px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full border border-slate-200">
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            {/* Entities */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Entidades Detectadas</h2>
              
              <div className="space-y-4">
                {insights.entities?.companies?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase flex items-center mb-2">
                      <Building2 size={14} className="mr-1" /> Empresas
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {insights.entities.companies.map((c: string, i: number) => (
                        <span key={i} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded border border-blue-100">{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {insights.entities?.people?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase flex items-center mb-2">
                      <Users size={14} className="mr-1" /> Personas
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {insights.entities.people.map((p: string, i: number) => (
                        <span key={i} className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded border border-purple-100">{p}</span>
                      ))}
                    </div>
                  </div>
                )}

                {insights.entities?.locations?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase flex items-center mb-2">
                      <MapPin size={14} className="mr-1" /> Ubicaciones
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {insights.entities.locations.map((l: string, i: number) => (
                        <span key={i} className="px-2 py-1 bg-emerald-50 text-emerald-700 text-xs rounded border border-emerald-100">{l}</span>
                      ))}
                    </div>
                  </div>
                )}
                
                {insights.entities?.contacts?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase flex items-center mb-2">
                      <Mail size={14} className="mr-1" /> Contactos
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {insights.entities.contacts.map((c: string, i: number) => (
                        <span key={i} className="px-2 py-1 bg-orange-50 text-orange-700 text-xs rounded border border-orange-100">{c}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
