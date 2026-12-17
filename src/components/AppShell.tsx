"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Building2,
  Database,
} from "lucide-react";
import { cerrarSesion, obtenerPerfilActual } from "@/lib/repositorio";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { PerfilUsuario } from "@/lib/rbac";

interface AppShellProps {
  children: (perfil: PerfilUsuario) => React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Mantenedor", icon: LayoutDashboard },
  { href: "/calificaciones/nueva", label: "Ingreso Manual", icon: FilePlus2 },
  { href: "/carga-masiva", label: "Carga Masiva CSV", icon: FileSpreadsheet },
  { href: "/auditoria", label: "Auditoría", icon: History },
  { href: "/seguridad", label: "Seguridad y RLS", icon: ShieldCheck },
];

export default function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorSesion, setErrorSesion] = useState("");
  const supabaseActivo = isSupabaseConfigured();

  useEffect(() => {
    let mounted = true;
    obtenerPerfilActual()
      .then((p) => {
        if (!mounted) return;
        if (!p) {
          window.location.replace("/login");
          return;
        }
        setPerfil(p);
      })
      .catch((err) => {
        if (!mounted) return;
        setErrorSesion(
          err instanceof Error ? err.message : "No se pudo verificar la sesión en Supabase."
        );
      })
      .finally(() => {
        if (mounted) setCargando(false);
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleLogout() {
    await cerrarSesion();
    window.location.replace("/login");
  }

  if (errorSesion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200 p-4">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/40 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-red-400">Problema al verificar perfil en Supabase</h2>
          <p className="text-xs text-slate-300 leading-relaxed">{errorSesion}</p>
          <div className="flex gap-2">
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
            >
              Cerrar sesión e ir a Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cargando || !perfil) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium">Verificando sesión y permisos RLS...</p>
          <button
            onClick={() => window.location.replace("/login")}
            className="text-xs text-orange-400 underline cursor-pointer"
          >
            Ir a iniciar sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#0b1f3a] text-white border-b-2 border-orange-600 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-orange-600 font-extrabold text-white tracking-tight">
                n
              </span>
              <div>
                <div className="font-extrabold text-base leading-none tracking-tight">
                  nuam <span className="text-orange-400">Exchange</span>
                </div>
                <div className="text-[11px] text-slate-300 leading-tight whitespace-nowrap">
                  Calificaciones Tributarias · TIHV43
                </div>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                      active
                        ? "bg-orange-600 text-white"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end text-xs max-w-[200px]">
              <span className="font-bold text-white truncate w-full text-right">
                {perfil.nombre_completo}
              </span>
              <span className="text-slate-300 flex items-center gap-1 truncate max-w-full">
                <Building2 className="w-3 h-3 text-orange-400 shrink-0" />
                <span className="truncate">
                  {perfil.rol === "ADMIN_BOLSA"
                    ? "Admin Bolsa (Global)"
                    : perfil.corredora_nombre ?? "Corredora"}
                </span>
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer shrink-0"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Nav */}
        <nav className="lg:hidden flex overflow-x-auto gap-1 px-4 pb-2.5 border-t border-white/10 pt-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  active ? "bg-orange-600 text-white" : "bg-white/5 text-slate-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Environment Status Banner */}
      <div
        className={`text-xs px-4 py-1.5 border-b flex items-center justify-center gap-2 ${
          supabaseActivo
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-amber-50 border-amber-200 text-amber-900"
        }`}
      >
        <Database className="w-3.5 h-3.5 shrink-0" />
        {supabaseActivo ? (
          <span>
            Conectado en vivo a <strong>Supabase PostgreSQL + Auth + RLS</strong> · Sección V-IEC-N4-P2-C1
          </span>
        ) : (
          <span>
            <strong>Modo Previsualización Local:</strong> configura{" "}
            <code className="bg-amber-100 px-1 rounded">.env.local</code> con tu proyecto{" "}
            <strong>Supabase</strong> para activar persistencia en la nube y RLS real.
          </span>
        )}
      </div>

      {/* Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children(perfil)}
      </main>

      <footer className="border-t border-slate-200 bg-white text-xs text-slate-500 py-3 px-6 text-center">
        nuam Exchange · Mantenedor de Calificaciones Tributarias (DJ 1948 / DJ 1922) · INACAP TIHV43 · V-IEC-N4-P2-C1
      </footer>
    </div>
  );
}
