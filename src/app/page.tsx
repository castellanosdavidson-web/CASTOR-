"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Headphones, AudioLines, Sparkles, LogIn, Globe, Check } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Por favor, completa todos los campos.");
      return;
    }

    const role = email.toLowerCase() === "castellanosdavidson@gmail.com" ? "admin" : "user";
    const userName = name || email.split('@')[0];

    // Simular autenticación exitosa para cualquier correo
    localStorage.setItem("castor_user", JSON.stringify({ email, name: userName, role }));
    router.push("/dashboard");
  };

  const handleOAuthLogin = (provider: string) => {
    // Simulate OAuth Login
    const mockEmail = `${provider.toLowerCase()}@castor.ai`;
    const role = mockEmail === "castellanosdavidson@gmail.com" ? "admin" : "user";
    
    localStorage.setItem(
      "castor_user",
      JSON.stringify({ 
        email: mockEmail, 
        name: provider === "Google" ? "Alex G." : "Alex M.",
        role
      })
    );
    router.push("/dashboard");
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotSent(true);
    setTimeout(() => {
      setShowForgotModal(false);
      setForgotSent(false);
      setForgotEmail("");
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row antialiased selection:bg-primary-fixed selection:text-on-primary-fixed font-inter">
      {/* Left side panel (Brand and Pitch) */}
      <div className="md:w-1/2 bg-surface-container flex flex-col justify-between p-8 md:p-16 border-b md:border-b-0 md:border-r border-border-subtle">
        <div className="flex items-center gap-2 text-primary font-bold text-2xl tracking-tight">
          <AudioLines className="h-8 w-8 stroke-[2.5]" />
          <span>CASTOR</span>
        </div>
        
        <div className="my-auto max-w-md py-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary font-label-md text-label-md font-semibold mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Motor Gemini 1.5 Flash</span>
          </div>
          <h2 className="text-display-lg font-display-lg leading-tight text-on-surface mb-6">
            Transcripción precisa y análisis automático
          </h2>
          <p className="text-body-lg text-on-surface-variant leading-relaxed">
            Convierte grabaciones de hasta 20 GB y 12 horas en texto estructurado con detección de hablantes y extracción de insights accionables en segundos.
          </p>
        </div>

        <div className="text-label-md text-on-surface-variant font-mono">
          © 2026 CASTOR Corp. Todos los derechos reservados.
        </div>
      </div>

      {/* Right side panel (Auth Forms) */}
      <div className="flex-1 flex items-center justify-center p-8 md:p-16 bg-surface-container-lowest">
        <div className="w-full max-w-sm flex flex-col gap-8">
          <div>
            <h1 className="text-headline-lg font-headline-lg text-on-surface mb-2">
              {isLogin ? "Inicia sesión" : "Crea tu cuenta"}
            </h1>
            <p className="text-body-md text-on-surface-variant">
              {isLogin 
                ? "Ingresa con tu correo y contraseña para acceder a tus archivos." 
                : "Regístrate gratis para comenzar a transcribir"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="p-3 bg-error/10 border border-error/20 text-error rounded-lg text-body-md font-medium">
                {error}
              </div>
            )}

            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <label className="text-label-md text-on-surface-variant font-medium">Nombre</label>
                <input
                  type="text"
                  placeholder="Tu nombre completo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-label-md text-on-surface-variant font-medium">Correo electrónico</label>
              <input
                type="email"
                placeholder="ejemplo@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-label-md text-on-surface-variant font-medium">Contraseña</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-label-md text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              />
            </div>

            <button
              type="submit"
              className="bg-primary hover:opacity-90 text-on-primary font-label-md text-label-md px-4 py-2.5 rounded-lg shadow-sm font-semibold transition-opacity flex items-center justify-center gap-2 mt-2"
            >
              <LogIn className="h-4 w-4" />
              <span>{isLogin ? "Iniciar sesión" : "Registrarse"}</span>
            </button>
          </form>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-border-subtle"></div>
            <span className="flex-shrink mx-4 text-on-surface-variant text-[12px] uppercase font-mono">o continuar con</span>
            <div className="flex-grow border-t border-border-subtle"></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleOAuthLogin("Google")}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border-subtle rounded-lg bg-surface hover:bg-surface-container-low text-on-surface text-label-md font-semibold shadow-sm transition-colors"
            >
              <Globe className="h-4 w-4 text-red-500" />
              <span>Google</span>
            </button>
            <button
              onClick={() => handleOAuthLogin("Microsoft")}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border-subtle rounded-lg bg-surface hover:bg-surface-container-low text-on-surface text-label-md font-semibold shadow-sm transition-colors"
            >
              <Headphones className="h-4 w-4 text-blue-500" />
              <span>Microsoft</span>
            </button>
          </div>

          <div className="text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError("");
              }}
              className="text-body-md text-on-surface-variant"
            >
              {isLogin ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
              <span className="text-primary font-semibold hover:underline">
                {isLogin ? "Regístrate" : "Inicia sesión"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-border-subtle rounded-xl p-6 w-full max-w-sm shadow-xl flex flex-col gap-4">
            <div>
              <h3 className="text-title-md font-title-md text-on-surface mb-1">Recuperar contraseña</h3>
              <p className="text-body-md text-on-surface-variant">
                Ingresa tu correo para recibir un enlace de restablecimiento.
              </p>
            </div>
            
            {forgotSent ? (
              <div className="p-4 bg-green-50 border border-green-200 text-success-green rounded-lg flex items-center gap-2">
                <Check className="h-5 w-5 shrink-0" />
                <span className="text-body-md font-medium">¡Correo enviado! Revisa tu bandeja de entrada.</span>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  placeholder="correo@ejemplo.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-body-md focus:outline-none focus:border-primary focus:ring-1"
                />
                <div className="flex gap-2 justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 border border-border-subtle rounded-lg text-label-md font-semibold hover:bg-surface-container-low"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-on-primary rounded-lg text-label-md font-semibold hover:opacity-90 shadow-sm"
                  >
                    Enviar instrucciones
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
