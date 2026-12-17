"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calculator, CheckCircle2, AlertTriangle, Save, ArrowLeft } from "lucide-react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { COLUMNAS_DJ, MERCADOS, TIPOS_DJ, TODAS_LAS_COLUMNAS } from "@/lib/columnas-dj";
import {
  calcularFactoresDesdeMontos,
  formatearFactor8,
  validarFactores,
} from "@/lib/motor-calculo";
import { calificacionManualSchema } from "@/lib/validaciones";
import {
  guardarCalificacionManual,
  obtenerCalificacionPorId,
} from "@/lib/repositorio";
import type { PerfilUsuario } from "@/lib/rbac";

function FormularioManual({ perfil }: { perfil: PerfilUsuario }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id") || undefined;

  const [tipoDj, setTipoDj] = useState<"DJ1948" | "DJ1922">("DJ1948");
  const [ejercicio, setEjercicio] = useState(2025);
  const [mercado, setMercado] = useState<"AC" | "CF" | "FI" | "RF">("AC");
  const [instrumento, setInstrumento] = useState("");
  const [fechaPago, setFechaPago] = useState("2025-05-15");
  const [secuencia, setSecuencia] = useState(10010001);
  const [descripcion, setDescripcion] = useState("");
  const [dividendo, setDividendo] = useState(0);
  const [isfut, setIsfut] = useState(false);
  const [inscrito, setInscrito] = useState(true);
  const [metodo, setMetodo] = useState<"MONTOS" | "FACTORES">("MONTOS");

  const [montos, setMontos] = useState<Record<number, number>>(() => {
    const m: Record<number, number> = {};
    for (const c of TODAS_LAS_COLUMNAS) m[c] = 0;
    return m;
  });
  const [factores, setFactores] = useState<Record<number, number>>(() => {
    const f: Record<number, number> = {};
    for (const c of TODAS_LAS_COLUMNAS) f[c] = 0;
    return f;
  });

  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!editId) return;
    obtenerCalificacionPorId(perfil, editId).then((item) => {
      if (!item) return;
      setTipoDj(item.tipo_dj);
      setEjercicio(item.ejercicio);
      setMercado(item.mercado_codigo);
      setInstrumento(item.instrumento);
      setFechaPago(item.fecha_pago);
      setSecuencia(item.secuencia_evento);
      setDescripcion(item.descripcion);
      setDividendo(item.dividendo);
      setIsfut(item.isfut);
      setInscrito(item.inscrito);
      setMetodo(item.metodo);
      setMontos(item.montos);
      setFactores(item.factores);
    });
  }, [editId, perfil]);

  const validacion = useMemo(() => validarFactores(factores), [factores]);

  function convertirMontosAFactores() {
    setError("");
    try {
      const calc = calcularFactoresDesdeMontos(montos);
      setFactores(calc);
      const sumaMontosBase = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].reduce(
        (acc, c) => acc + (montos[c] || 0),
        0
      );
      if (dividendo === 0 && sumaMontosBase > 0) {
        setDividendo(sumaMontosBase);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al convertir montos.");
    }
  }

  async function handleGuardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const parsed = calificacionManualSchema.safeParse({
      tipo_dj: tipoDj,
      ejercicio,
      mercado_codigo: mercado,
      instrumento,
      fecha_pago: fechaPago,
      secuencia_evento: secuencia,
      descripcion,
      dividendo,
      valor_historico: dividendo,
      factor_actualizacion: 1,
      isfut,
      inscrito,
      metodo,
    });

    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(" · "));
      return;
    }

    let factoresFinales = factores;
    if (metodo === "MONTOS") {
      try {
        factoresFinales = calcularFactoresDesdeMontos(montos);
        setFactores(factoresFinales);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error convirtiendo montos.");
        return;
      }
    }

    const val = validarFactores(factoresFinales);
    if (!val.valido) {
      setError(val.errores.join(" "));
      return;
    }

    setGuardando(true);
    try {
      await guardarCalificacionManual(perfil, {
        id: editId,
        tipo_dj: parsed.data.tipo_dj,
        ejercicio: parsed.data.ejercicio,
        mercado_codigo: parsed.data.mercado_codigo,
        instrumento: parsed.data.instrumento,
        fecha_pago: parsed.data.fecha_pago,
        descripcion: parsed.data.descripcion,
        secuencia_evento: parsed.data.secuencia_evento,
        dividendo: parsed.data.dividendo,
        valor_historico: parsed.data.dividendo,
        factor_actualizacion: 1,
        isfut: parsed.data.isfut,
        inscrito: parsed.data.inscrito,
        metodo: parsed.data.metodo,
        montos,
        factores: factoresFinales,
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando calificación.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={handleGuardar} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Volver al Mantenedor
          </Link>
          <h1 className="text-2xl font-extrabold text-[#0b1f3a]">
            {editId ? "Editar Calificación Tributaria" : "Ingreso Manual de Calificación Tributaria"}
          </h1>
          <p className="text-xs text-slate-600">
            Declaraciones Juradas DJ 1948 / DJ 1922 · Conversión automática Montos → Factores (8 decimales).
          </p>
        </div>

        <button
          type="submit"
          disabled={guardando || !validacion.valido}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {guardando ? "Guardando..." : "Guardar y Auditar"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3.5 text-xs font-semibold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Cabecera del Instrumento */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Tipo DJ</label>
          <select
            value={tipoDj}
            onChange={(e) => setTipoDj(e.target.value as "DJ1948" | "DJ1922")}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {TIPOS_DJ.map((t) => (
              <option key={t.codigo} value={t.codigo}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Ejercicio (Año)</label>
          <input
            type="number"
            value={ejercicio}
            onChange={(e) => setEjercicio(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Mercado</label>
          <select
            value={mercado}
            onChange={(e) => setMercado(e.target.value as "AC" | "CF" | "FI" | "RF")}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {MERCADOS.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.codigo} · {m.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Instrumento *</label>
          <input
            type="text"
            required
            value={instrumento}
            onChange={(e) => setInstrumento(e.target.value.toUpperCase())}
            placeholder="Ej. CHILE, FALABELLA"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-bold"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Fecha de Pago</label>
          <input
            type="date"
            required
            value={fechaPago}
            onChange={(e) => setFechaPago(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Secuencia Evento (&gt;10000)</label>
          <input
            type="number"
            required
            min={10001}
            value={secuencia}
            onChange={(e) => setSecuencia(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Dividendo Total ($)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={dividendo}
            onChange={(e) => setDividendo(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
          />
        </div>

        <div>
          <label className="block font-bold uppercase text-slate-500 mb-1">Descripción</label>
          <input
            type="text"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Glosa del dividendo"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      {/* Selector de Método + Regla crítica en vivo */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase text-slate-600">Método de Ingreso:</span>
          <button
            type="button"
            onClick={() => setMetodo("MONTOS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              metodo === "MONTOS"
                ? "bg-[#0b1f3a] text-white border-[#0b1f3a]"
                : "bg-slate-50 text-slate-700 border-slate-300"
            }`}
          >
            Por Montos (Conversión automática)
          </button>
          <button
            type="button"
            onClick={() => setMetodo("FACTORES")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              metodo === "FACTORES"
                ? "bg-[#0b1f3a] text-white border-[#0b1f3a]"
                : "bg-slate-50 text-slate-700 border-slate-300"
            }`}
          >
            Por Factores Directos (8 decimales)
          </button>

          {metodo === "MONTOS" && (
            <button
              type="button"
              onClick={convertirMontosAFactores}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              Calcular Factores Ahora
            </button>
          )}
        </div>

        <div
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center gap-2.5 font-bold ${
            validacion.valido
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-300 text-red-700"
          }`}
        >
          {validacion.valido ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600" />
          )}
          <span>
            Suma Factores 8 al 16:{" "}
            <span className="font-mono">{formatearFactor8(validacion.suma8a16)}</span> / 1.00000000
          </span>
        </div>
      </div>

      {/* Tabla de 30 Columnas (8 a 37) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3 text-xs font-bold uppercase tracking-wider flex justify-between">
          <span>Columnas Tributarias SII (8 a 37)</span>
          <span className="text-orange-400">Regla: Σ Factores 8..16 ≤ 1 (8vo decimal)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                <th className="p-2.5 border-b border-slate-200 w-16 text-center">Col.</th>
                <th className="p-2.5 border-b border-slate-200 text-left">Descripción</th>
                <th className="p-2.5 border-b border-slate-200 w-24 text-center">Regla</th>
                <th className="p-2.5 border-b border-slate-200 w-44 text-right">Monto ($)</th>
                <th className="p-2.5 border-b border-slate-200 w-44 text-right">Factor (8 dec.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {COLUMNAS_DJ.map((col) => (
                <tr key={col.numero} className={col.enTopeSuma8a16 ? "bg-orange-50/30" : ""}>
                  <td className="p-2.5 text-center font-mono font-bold text-[#0b1f3a]">
                    {col.numero}
                  </td>
                  <td className="p-2.5 text-slate-700">{col.descripcion}</td>
                  <td className="p-2.5 text-center">
                    {col.enTopeSuma8a16 ? (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold">
                        Tope 8-16
                      </span>
                    ) : col.enBaseCalculo ? (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                        Base 8-19
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Crédito</span>
                    )}
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      disabled={metodo !== "MONTOS"}
                      value={montos[col.numero] || ""}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setMontos((prev) => ({ ...prev, [col.numero]: val }));
                      }}
                      placeholder="0"
                      className="w-full text-right font-mono rounded-lg border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100"
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step="0.00000001"
                      disabled={metodo !== "FACTORES"}
                      value={factores[col.numero] || ""}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setFactores((prev) => ({ ...prev, [col.numero]: val }));
                      }}
                      placeholder="0.00000000"
                      className="w-full text-right font-mono rounded-lg border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-100"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </form>
  );
}

export default function NuevaCalificacionPage() {
  return (
    <AppShell>
      {(perfil) => (
        <Suspense fallback={<div className="p-6 text-sm text-slate-500">Cargando formulario...</div>}>
          <FormularioManual perfil={perfil} />
        </Suspense>
      )}
    </AppShell>
  );
}
