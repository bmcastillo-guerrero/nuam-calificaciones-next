"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck, Building2, AlertCircle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { DEMO_PERFILES, iniciarSesionDemo } from "@/lib/repositorio";

export default function LoginPage() {
  const router = useRouter();
  const supabaseActivo = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      if (!supabaseActivo) {
        const match = DEMO_PERFILES.find(
          (p) => p.email.toLowerCase() === email.trim().toLowerCase()
        );
        iniciarSesionDemo(match ? match.id : DEMO_PERFILES[0].id);
        router.replace("/");
        return;
      }

      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) {
        setError("Credenciales inválidas o usuario no registrado en Supabase Auth.");
        return;
      }
      router.replace("/");
    } finally {
      setCargando(false);
    }
  }

  function handleDemoQuickLogin(perfilId: string) {
    iniciarSesionDemo(perfilId);
    router.replace("/");
  }

  return (
    <div className="min-h-screen bg-[#0b1f3a] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-900 text-white px-6 py-6 border-b-4 border-orange-600">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-orange-600 font-extrabold text-lg">
              n
            </span>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                nuam <span className="text-orange-400">Exchange</span>
              </h1>
              <p className="text-xs text-slate-300">
                Mantenedor de Calificaciones Tributarias · TIHV43
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {supabaseActivo ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Correo Institucional
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="corredor_a@nuam-demo.cl"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {cargando ? "Validando en Supabase Auth..." : "Ingresar al Sistema"}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                <strong>Modo Previsualización Local:</strong> aún no hay credenciales Supabase en{" "}
                <code>.env.local</code>. Selecciona un perfil para probar RBAC y aislamiento por corredora:
              </div>
              {DEMO_PERFILES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleDemoQuickLogin(p.id)}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50/40 transition flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{p.nombre_completo}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-orange-600" />
                      {p.email} · <span className="font-semibold">{p.rol}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-orange-600">Entrar →</span>
                </button>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Acceso protegido con Control de Roles (RBAC), Row Level Security (RLS), OWASP Top 10,
              Ley N° 19.628, Ley N° 21.663 y Decreto N° 7.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
