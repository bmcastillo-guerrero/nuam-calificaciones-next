"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Eye,
  FilePlus2,
  FileSpreadsheet,
  Pencil,
  Search,
  Trash2,
  X,
  CheckCircle2,
  Building2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  eliminarCalificacionLogica,
  listarCalificaciones,
  type CalificacionItem,
} from "@/lib/repositorio";
import { COLUMNAS_DJ, MERCADOS, TIPOS_DJ } from "@/lib/columnas-dj";
import { puedeModificarCalificacion, type PerfilUsuario } from "@/lib/rbac";
import { formatearFactor8, validarFactores } from "@/lib/motor-calculo";

function MantenedorContenido({ perfil }: { perfil: PerfilUsuario }) {
  const [items, setItems] = useState<CalificacionItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  // Filtros
  const [fMercado, setFMercado] = useState("");
  const [fOrigen, setFOrigen] = useState("");
  const [fDj, setFDj] = useState("");
  const [fEjercicio, setFEjercicio] = useState("");
  const [fInstrumento, setFInstrumento] = useState("");

  // Modales
  const [detalleItem, setDetalleItem] = useState<CalificacionItem | null>(null);
  const [eliminarItem, setEliminarItem] = useState<CalificacionItem | null>(null);

  async function cargar() {
    setCargando(true);
    setError("");
    try {
      const data = await listarCalificaciones(perfil);
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error cargando calificaciones.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil.id]);

  const filtrados = useMemo(() => {
    return items.filter((c) => {
      if (fMercado && c.mercado_codigo !== fMercado) return false;
      if (fOrigen && c.origen !== fOrigen) return false;
      if (fDj && c.tipo_dj !== fDj) return false;
      if (fEjercicio && String(c.ejercicio) !== fEjercicio.trim()) return false;
      if (
        fInstrumento &&
        !c.instrumento.toUpperCase().includes(fInstrumento.trim().toUpperCase())
      ) {
        return false;
      }
      return true;
    });
  }, [items, fMercado, fOrigen, fDj, fEjercicio, fInstrumento]);

  async function confirmarEliminacion() {
    if (!eliminarItem) return;
    try {
      await eliminarCalificacionLogica(perfil, eliminarItem);
      setMensaje(`Calificación ${eliminarItem.instrumento} eliminada lógicamente y auditada.`);
      setEliminarItem(null);
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar.");
    }
  }

  const totalLocales = items.filter((c) => c.corredora_id !== null).length;
  const totalSistema = items.filter((c) => c.origen === "SISTEMA").length;

  return (
    <div className="space-y-6">
      {/* Encabezado y Acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b1f3a] tracking-tight">
            Mantenedor de Calificaciones Tributarias
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Gestión de factores DJ 1948 / DJ 1922 (columnas 8 a 37) con aislamiento RLS por corredora.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/calificaciones/nueva"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition"
          >
            <FilePlus2 className="w-4 h-4" />
            Ingreso Manual
          </Link>
          <Link
            href="/carga-masiva"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b1f3a] hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Carga Masiva CSV
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Visibles (RLS)</div>
          <div className="text-2xl font-extrabold text-[#0b1f3a] mt-1">{items.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Calificaciones Locales</div>
          <div className="text-2xl font-extrabold text-orange-600 mt-1">{totalLocales}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Referencia Bolsa (Sistema)</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{totalSistema}</div>
        </div>
      </div>

      {mensaje && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {mensaje}
          </span>
          <button onClick={() => setMensaje("")} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Tipo DJ</label>
          <select
            value={fDj}
            onChange={(e) => setFDj(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
          >
            <option value="">Todas</option>
            {TIPOS_DJ.map((d) => (
              <option key={d.codigo} value={d.codigo}>
                {d.codigo}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Mercado</label>
          <select
            value={fMercado}
            onChange={(e) => setFMercado(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
          >
            <option value="">Todos</option>
            {MERCADOS.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.codigo} · {m.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Origen</label>
          <select
            value={fOrigen}
            onChange={(e) => setFOrigen(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
          >
            <option value="">Todos</option>
            <option value="MANUAL">MANUAL</option>
            <option value="ARCHIVO">ARCHIVO</option>
            <option value="SISTEMA">SISTEMA (Bolsa)</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Ejercicio</label>
          <input
            type="text"
            value={fEjercicio}
            onChange={(e) => setFEjercicio(e.target.value)}
            placeholder="Ej. 2025"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Instrumento</label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={fInstrumento}
              onChange={(e) => setFInstrumento(e.target.value)}
              placeholder="CHILE, FALABELLA..."
              className="w-full rounded-lg border border-slate-300 pl-8 pr-2.5 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Tabla principal */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-100 uppercase tracking-wider text-[11px]">
                <th className="px-3.5 py-3">DJ / Año</th>
                <th className="px-3.5 py-3">Instrumento</th>
                <th className="px-3.5 py-3">Mercado</th>
                <th className="px-3.5 py-3">Origen / Corredora</th>
                <th className="px-3.5 py-3">Secuencia</th>
                <th className="px-3.5 py-3 text-right">Dividendo ($)</th>
                <th className="px-3.5 py-3 text-right">Σ Fact. 8-16</th>
                <th className="px-3.5 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cargando ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Cargando calificaciones tributarias...
                  </td>
                </tr>
              ) : filtrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No existen registros para los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filtrados.map((c) => {
                  const val = validarFactores(c.factores);
                  const editable = puedeModificarCalificacion(perfil, c.corredora_id);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition">
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className="font-bold text-[#0b1f3a]">{c.tipo_dj}</span>
                        <div className="text-[11px] text-slate-500">{c.ejercicio}</div>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-bold text-slate-900">{c.instrumento}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[210px]">
                          {c.descripcion || "Sin descripción"}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-semibold">{c.mercado_codigo}</td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.origen === "SISTEMA"
                              ? "bg-emerald-100 text-emerald-800"
                              : c.origen === "ARCHIVO"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-orange-100 text-orange-800"
                          }`}
                        >
                          {c.origen}
                        </span>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3" />
                          {c.corredora_nombre ?? "Bolsa"}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-mono">{c.secuencia_evento}</td>
                      <td className="px-3.5 py-3 text-right font-mono">
                        {c.dividendo.toLocaleString("es-CL")}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-bold">
                        <span className={val.valido ? "text-emerald-700" : "text-red-600"}>
                          {formatearFactor8(val.suma8a16)}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetalleItem(c)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                            title="Ver 30 columnas (8 a 37)"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {editable && (
                            <>
                              <Link
                                href={`/calificaciones/nueva?id=${c.id}`}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-blue-700"
                                title="Editar calificación"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                onClick={() => setEliminarItem(c)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Eliminar (borrado lógico)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detalle 30 Columnas */}
      {detalleItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-[#0b1f3a] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">
                  Detalle Factores 8 a 37 · {detalleItem.instrumento} ({detalleItem.tipo_dj} · {detalleItem.ejercicio})
                </h2>
                <p className="text-xs text-slate-300">
                  Secuencia {detalleItem.secuencia_evento} · Método {detalleItem.metodo} · Fecha pago {detalleItem.fecha_pago}
                </p>
              </div>
              <button onClick={() => setDetalleItem(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                    <th className="p-2 border border-slate-200 w-16 text-center">Col.</th>
                    <th className="p-2 border border-slate-200 text-left">Descripción SII</th>
                    <th className="p-2 border border-slate-200 text-right w-32">Monto ($)</th>
                    <th className="p-2 border border-slate-200 text-right w-32">Factor (8 dec.)</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMNAS_DJ.map((col) => {
                    const f = detalleItem.factores[col.numero] ?? 0;
                    const m = detalleItem.montos[col.numero] ?? 0;
                    const resaltada = f > 0 || m > 0;
                    return (
                      <tr
                        key={col.numero}
                        className={resaltada ? "bg-orange-50/50 font-semibold" : "text-slate-500"}
                      >
                        <td className="p-2 border border-slate-200 text-center font-mono">
                          {col.numero}
                        </td>
                        <td className="p-2 border border-slate-200">{col.descripcion}</td>
                        <td className="p-2 border border-slate-200 text-right font-mono">
                          {m > 0 ? m.toLocaleString("es-CL") : "-"}
                        </td>
                        <td className="p-2 border border-slate-200 text-right font-mono">
                          {formatearFactor8(f)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmación Eliminación Lógica */}
      {eliminarItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#0b1f3a]">
              Confirmar eliminación lógica
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              ¿Eliminar la calificación local <strong>{eliminarItem.instrumento}</strong> (secuencia{" "}
              {eliminarItem.secuencia_evento})? El registro cambiará a estado <code>ELIMINADA</code> y
              quedará trazado en el Log de Auditoría.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEliminarItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEliminacion}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return <AppShell>{(perfil) => <MantenedorContenido perfil={perfil} />}</AppShell>;
}
