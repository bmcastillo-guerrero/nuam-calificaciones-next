"use client";

import React, { useEffect, useMemo, useState } from "react";
import { History, Search, ShieldAlert, Building2 } from "lucide-react";
import AppShell from "@/components/AppShell";
import { listarAuditoria, type LogAuditoriaItem } from "@/lib/repositorio";
import type { PerfilUsuario } from "@/lib/rbac";

function AuditoriaContenido({ perfil }: { perfil: PerfilUsuario }) {
  const [logs, setLogs] = useState<LogAuditoriaItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [fAccion, setFAccion] = useState("");
  const [fTexto, setFTexto] = useState("");

  useEffect(() => {
    listarAuditoria(perfil)
      .then(setLogs)
      .finally(() => setCargando(false));
  }, [perfil]);

  const filtrados = useMemo(() => {
    return logs.filter((l) => {
      if (fAccion && l.accion !== fAccion) return false;
      if (fTexto) {
        const q = fTexto.toLowerCase();
        const hit =
          l.usuario_email.toLowerCase().includes(q) ||
          l.entidad.toLowerCase().includes(q) ||
          JSON.stringify(l.detalle).toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [logs, fAccion, fTexto]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b1f3a] flex items-center gap-2">
            <History className="w-6 h-6 text-orange-600" />
            Log de Auditoría Local por Corredora
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Registro inmutable (<em>append-only</em> sin UPDATE/DELETE en RLS) para trazabilidad y no repudio.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
          {perfil.rol === "ADMIN_BOLSA"
            ? "Vista Global Administrador Bolsa"
            : `Aislamiento RLS: ${perfil.corredora_nombre ?? "Corredora"}`}
        </span>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Acción</label>
          <select
            value={fAccion}
            onChange={(e) => setFAccion(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">Todas las acciones</option>
            <option value="CREAR">CREAR</option>
            <option value="EDITAR">EDITAR</option>
            <option value="ELIMINAR">ELIMINAR</option>
            <option value="CARGA_CSV">CARGA_CSV</option>
            <option value="LOGIN">LOGIN</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Buscar usuario, instrumento o detalle
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={fTexto}
              onChange={(e) => setFTexto(e.target.value)}
              placeholder="Ej. FALABELLA, corredor_a..."
              className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-100 uppercase text-[11px]">
                <th className="px-4 py-3">Fecha / Hora</th>
                <th className="px-4 py-3">Acción</th>
                <th className="px-4 py-3">Usuario / Rol</th>
                <th className="px-4 py-3">Corredora</th>
                <th className="px-4 py-3">Entidad</th>
                <th className="px-4 py-3">Detalle Técnico (JSON)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cargando ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    Cargando bitácora...
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No hay eventos de auditoría registrados para tu perfil.
                  </td>
                </tr>
              ) : (
                filtrados.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px]">
                      {new Date(l.creado_en).toLocaleString("es-CL")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.accion === "ELIMINAR"
                            ? "bg-red-100 text-red-800"
                            : l.accion === "CARGA_CSV"
                            ? "bg-blue-100 text-blue-800"
                            : l.accion === "CREAR"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {l.accion}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{l.usuario_email}</div>
                      <div className="text-[11px] text-slate-500">{l.rol_usuario}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <Building2 className="w-3.5 h-3.5 text-orange-600" />
                        {l.corredora_nombre ?? "Bolsa"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">{l.entidad}</td>
                    <td className="px-4 py-3">
                      <code className="bg-slate-100 px-2 py-1 rounded text-[11px] block max-w-md overflow-x-auto">
                        {JSON.stringify(l.detalle)}
                      </code>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AuditoriaPage() {
  return <AppShell>{(perfil) => <AuditoriaContenido perfil={perfil} />}</AppShell>;
}
