"use client";

import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2, Lock, Scale, ShieldCheck } from "lucide-react";
import AppShell from "@/components/AppShell";
import { listarCorredoras, type CorredoraItem } from "@/lib/repositorio";
import type { PerfilUsuario } from "@/lib/rbac";

const POLITICAS_RLS = [
  { tabla: "corredoras", regla: "ADMIN_BOLSA accede a todas; CORREDOR_BOLSA solo a su propia corredora." },
  { tabla: "perfiles_usuario", regla: "Cada usuario consulta su propio perfil; ADMIN_BOLSA gestiona roles." },
  { tabla: "calificaciones", regla: "CORREDOR_BOLSA ve referencias SISTEMA + locales propias; solo escribe en su corredora." },
  { tabla: "calificacion_columnas", regla: "Hereda aislamiento por corredora vía EXISTS sobre calificaciones." },
  { tabla: "lotes_carga", regla: "Segmentación estricta por corredora_id y usuario_id = auth.uid()." },
  { tabla: "log_auditoria", regla: "Política append-only (solo SELECT e INSERT, sin UPDATE ni DELETE para no repudio)." },
];

const MARCO_NORMATIVO = [
  {
    titulo: "Estándares OWASP Top 10",
    detalle:
      "Control de acceso por RLS/RBAC (A01 Broken Access Control), validación estricta Zod + tipos parametrizados Supabase (A03 Injection), cabeceras HTTP seguras (X-Frame-Options, nosniff, CSP) y neutralización de CSV Formula Injection.",
  },
  {
    titulo: "Ley N° 19.628 (Protección de Datos Personales)",
    detalle:
      "Minimización de datos personales en perfiles, separación lógica multi-corredora en base de datos, y confidencialidad mediante credenciales aisladas en variables de entorno.",
  },
  {
    titulo: "Ley Marco de Ciberseguridad N° 21.663 y Decreto N° 7",
    detalle:
      "Trazabilidad inmutable en log_auditoria para reporte de incidentes, integridad de cálculos financieros al 8vo decimal y control estricto de privilegios mínimos entre Corredor de Bolsa y Administrador Bolsa.",
  },
];

function SeguridadContenido({ perfil }: { perfil: PerfilUsuario }) {
  const [corredoras, setCorredoras] = useState<CorredoraItem[]>([]);

  useEffect(() => {
    listarCorredoras(perfil).then(setCorredoras).catch(() => {});
  }, [perfil]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0b1f3a] flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          Seguridad, Políticas RLS y Marco Normativo
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Arquitectura de ciberseguridad aplicada al mantenedor nuam Exchange (TIHV43 · Ingeniería en Ciberseguridad).
        </p>
      </div>

      {/* Matriz RBAC */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#0b1f3a]">
            <Lock className="w-4 h-4 text-orange-600" />
            Rol: CORREDOR_BOLSA
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
            <li>Consulta calificaciones oficiales de Bolsa (origen SISTEMA) y las propias de su corredora.</li>
            <li>Ingresa, edita y elimina lógicamente calificaciones manuales o lotes CSV solo en su corredora.</li>
            <li>Consulta únicamente el Log de Auditoría perteneciente a su corredora.</li>
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#0b1f3a]">
            <Lock className="w-4 h-4 text-emerald-600" />
            Rol: ADMIN_BOLSA
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
            <li>Visibilidad global de todas las corredoras, calificaciones y lotes cargados.</li>
            <li>Administración de corredoras, perfiles de usuario y catálogos DJ 1948 / DJ 1922.</li>
            <li>Supervisión transversal de la bitácora completa de auditoría ante fiscalizaciones.</li>
          </ul>
        </div>
      </div>

      {/* Políticas RLS */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3 text-xs font-bold uppercase tracking-wider">
          Políticas Row Level Security (Supabase PostgreSQL)
        </div>
        <div className="divide-y divide-slate-200">
          {POLITICAS_RLS.map((p) => (
            <div key={p.tabla} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-[#0b1f3a] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                public.{p.tabla}
              </span>
              <span className="text-slate-600">{p.regla}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Marco Normativo y OWASP */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {MARCO_NORMATIVO.map((m) => (
          <div key={m.titulo} className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-[#0b1f3a]">
              <Scale className="w-4 h-4 text-orange-600 shrink-0" />
              {m.titulo}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{m.detalle}</p>
          </div>
        ))}
      </div>

      {/* Corredoras visibles para el usuario actual */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#0b1f3a] flex items-center gap-2">
          <Building2 className="w-4 h-4 text-orange-600" />
          Corredoras Visibles para tu Sesión Actual ({corredoras.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {corredoras.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="font-bold text-slate-900">{c.nombre}</div>
              <div className="text-slate-500 mt-0.5">
                Código: <span className="font-mono">{c.codigo}</span> · RUT: <span className="font-mono">{c.rut}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SeguridadPage() {
  return <AppShell>{(perfil) => <SeguridadContenido perfil={perfil} />}</AppShell>;
}
