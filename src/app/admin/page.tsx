"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  AudioLines, Home, FileText, BarChart2, User, Search, Bell,
  Activity, Users, Database, Zap, Settings, ShieldCheck
} from "lucide-react";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email: string; name: string, role?: string } | null>(null);

  // Simulated metrics
  const [metrics] = useState({
    totalUsers: 12,
    activeSubscriptions: 3,
    apiCallsThisMonth: 1450,
    apiLimit: 5000,
    storageUsedGB: 15.4,
    revenueEst: 87.00
  });

  // Simulated users list
  const [usersList] = useState([
    { id: 1, name: "David C.", email: "castellanosdavidson@gmail.com", role: "admin", status: "active", usage: "450 mins" },
    { id: 2, name: "Alex G.", email: "demo@castor.ai", role: "user", status: "active", usage: "120 mins" },
    { id: 3, name: "Maria T.", email: "maria@abogados.com", role: "user", status: "trial", usage: "50 mins" },
    { id: 4, name: "Carlos R.", email: "carlos@estudio.co", role: "user", status: "inactive", usage: "0 mins" }
  ]);

  useEffect(() => {
    const savedUser = localStorage.getItem("castor_user");
    if (!savedUser) {
      router.push("/");
      return;
    }
    const parsedUser = JSON.parse(savedUser);
    if (parsedUser.role !== 'admin') {
      router.push("/dashboard");
      return;
    }
    setUser(parsedUser);
  }, [router]);

  if (!user) {
    return null; // Will redirect or show loader
  }

  const apiUsagePercent = (metrics.apiCallsThisMonth / metrics.apiLimit) * 100;

  return (
    <div className="bg-surface text-on-surface min-h-screen pb-24 md:pb-0 font-inter">
      {/* Top Navigation Bar */}
      <header className="bg-surface border-b border-border-subtle w-full flex justify-between items-center px-margin-mobile md:px-margin-desktop py-stack-sm max-w-container-max mx-auto h-16 sticky top-0 z-50">
        <div className="flex items-center gap-2 text-indigo-600 font-bold text-xl md:text-2xl tracking-tight">
          <ShieldCheck className="h-7 w-7" />
          <span>CASTOR Admin</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full border border-border-subtle bg-indigo-100 flex items-center justify-center font-bold text-indigo-700">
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
              <span>Volver a Usuario</span>
            </Link>
            
            <div className="mt-6 mb-2 px-4 text-xs font-bold uppercase text-gray-400 tracking-wider">
              Gestión
            </div>
            
            <Link 
              href="/admin"
              className="flex items-center gap-3 px-4 py-2 rounded-lg bg-indigo-50 text-indigo-700 font-body-md text-body-md font-semibold"
            >
              <Activity className="h-5 w-5" />
              <span>Resumen de API</span>
            </Link>
            <button className="flex items-center gap-3 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors font-body-md text-body-md w-full text-left">
              <Users className="h-5 w-5" />
              <span>Usuarios</span>
            </button>
            <button className="flex items-center gap-3 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors font-body-md text-body-md w-full text-left">
              <Database className="h-5 w-5" />
              <span>Planes y Pagos</span>
            </button>
            <button className="flex items-center gap-3 px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors font-body-md text-body-md w-full text-left">
              <Settings className="h-5 w-5" />
              <span>Configuración</span>
            </button>
          </nav>
        </aside>

        {/* Workspace Body */}
        <main className="flex-1 p-margin-mobile md:p-margin-desktop bg-gray-50/50">
          <div className="mb-8">
            <h1 className="font-title-md text-headline-lg font-bold text-gray-900 mb-2">Panel de Control General</h1>
            <p className="font-body-md text-body-md text-gray-600">Supervisa el uso de la API de Gemini y el estado del proyecto.</p>
          </div>

          {/* Quick Stats Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-stack-lg">
            <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-start">
                <span className="font-label-md text-sm text-gray-500 uppercase tracking-wide">Uso de Gemini API</span>
                <Zap className="h-5 w-5 text-amber-500" />
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-gray-900">{metrics.apiCallsThisMonth}</span>
                  <span className="text-sm text-gray-500">/ {metrics.apiLimit} reqs</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full mt-3 overflow-hidden">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${apiUsagePercent > 80 ? 'bg-red-500' : 'bg-indigo-500'}`}
                    style={{ width: `${apiUsagePercent}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-start">
                <span className="font-label-md text-sm text-gray-500 uppercase tracking-wide">Usuarios Totales</span>
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">{metrics.totalUsers}</span>
                <span className="text-sm text-green-500 font-medium">+3 esta semana</span>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-start">
                <span className="font-label-md text-sm text-gray-500 uppercase tracking-wide">Almacenamiento</span>
                <Database className="h-5 w-5 text-purple-500" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">{metrics.storageUsedGB} GB</span>
                <span className="text-sm text-gray-500">en la nube</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-900 to-indigo-700 border border-indigo-800 rounded-xl p-5 flex flex-col justify-between shadow-sm text-white">
              <div className="flex justify-between items-start">
                <span className="font-label-md text-sm text-indigo-200 uppercase tracking-wide">Ingresos Estimados</span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold">${metrics.revenueEst}</span>
                <span className="text-sm text-indigo-200">USD / mes</span>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-bold text-gray-900">Usuarios Registrados</h2>
              <button className="text-sm text-indigo-600 font-semibold hover:text-indigo-800">Ver todos</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">Nombre / Correo</th>
                    <th className="px-6 py-3 font-medium">Rol</th>
                    <th className="px-6 py-3 font-medium">Uso (Minutos)</th>
                    <th className="px-6 py-3 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{u.name}</div>
                        <div className="text-gray-500 text-xs">{u.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-medium">
                        {u.usage}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold 
                          ${u.status === 'active' ? 'bg-green-100 text-green-700' : 
                            u.status === 'trial' ? 'bg-amber-100 text-amber-700' : 
                            'bg-red-100 text-red-700'}`}
                        >
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
