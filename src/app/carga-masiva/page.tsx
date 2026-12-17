"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  UploadCloud,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  generarCsvEjemplo,
  parsearYValidarCsv,
  type ModoCargaCsv,
  type ResultadoPreviaCsv,
} from "@/lib/csv-parser";
import { formatearFactor8 } from "@/lib/motor-calculo";
import { confirmarLoteCsv } from "@/lib/repositorio";
import type { PerfilUsuario } from "@/lib/rbac";

function CargaMasivaContenido({ perfil }: { perfil: PerfilUsuario }) {
  const router = useRouter();
  const [modo, setModo] = useState<ModoCargaCsv>("FACTORES");
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [previa, setPrevia] = useState<ResultadoPreviaCsv | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [confirmando, setConfirmando] = useState(false);

  function procesarTextoCsv(texto: string, nombre: string, modoActual: ModoCargaCsv) {
    setError("");
    setMensaje("");
    try {
      const res = parsearYValidarCsv(texto, modoActual);
      setPrevia(res);
      setNombreArchivo(nombre);
    } catch (e) {
      setPrevia(null);
      setError(e instanceof Error ? e.message : "No se pudo leer el archivo CSV.");
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      procesarTextoCsv(String(reader.result || ""), file.name, modo);
    };
    reader.readAsText(file, "utf-8");
  }

  function descargarEjemplo(conError: boolean) {
    const contenido = generarCsvEjemplo(conError);
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = conError ? "nuam_ejemplo_con_error.csv" : "nuam_ejemplo_valido.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleConfirmar() {
    if (!previa) return;
    const validas = previa.filas.filter((f) => f.valida);
    if (validas.length === 0) {
      setError("No existen filas válidas para guardar en Supabase.");
      return;
    }
    setConfirmando(true);
    setError("");
    try {
      const n = await confirmarLoteCsv(
        perfil,
        nombreArchivo || "carga_manual.csv",
        modo,
        validas,
        previa.conErrores
      );
      setMensaje(`Lote confirmado: ${n} calificación(es) guardada(s) y auditada(s).`);
      setPrevia(null);
      setTimeout(() => router.push("/"), 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error persistiendo lote CSV.");
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b1f3a]">
            Carga Masiva CSV con Previsualización
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Parseo seguro (protegido contra CSV Injection), previsualización y validación estricta{" "}
            <strong>Σ Factores 8 al 16 ≤ 1.00000000</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => descargarEjemplo(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            Plantilla CSV Válida
          </button>
          <button
            type="button"
            onClick={() => descargarEjemplo(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            CSV de Prueba con Error (&gt;1)
          </button>
        </div>
      </div>

      {/* Selector de modo + Dropzone */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase text-slate-600">Formato del CSV:</span>
          <button
            type="button"
            onClick={() => setModo("FACTORES")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              modo === "FACTORES"
                ? "bg-[#0b1f3a] text-white border-[#0b1f3a]"
                : "bg-slate-50 text-slate-700 border-slate-300"
            }`}
          >
            CSV de Factores (c8..c37)
          </button>
          <button
            type="button"
            onClick={() => setModo("MONTOS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              modo === "MONTOS"
                ? "bg-[#0b1f3a] text-white border-[#0b1f3a]"
                : "bg-slate-50 text-slate-700 border-slate-300"
            }`}
          >
            CSV de Montos (convierte automático a factores)
          </button>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-orange-500 rounded-2xl p-8 bg-slate-50/70 cursor-pointer transition">
          <UploadCloud className="w-10 h-10 text-orange-600 mb-2" />
          <span className="text-sm font-bold text-slate-800">
            Haz clic aquí para seleccionar un archivo <code>.csv</code>
          </span>
          <span className="text-xs text-slate-500 mt-1">
            Columnas soportadas: tipo_dj, ejercicio, mercado, instrumento, fecha_pago, secuencia_evento, c8..c37
          </span>
          <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              procesarTextoCsv(generarCsvEjemplo(true), "demo_prueba_mixta.csv", "FACTORES")
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Probar ahora con CSV mixto (1 fila válida + 1 fila con suma &gt; 1)
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-xs font-semibold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {mensaje && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{mensaje}</span>
        </div>
      )}

      {/* Previsualización */}
      {previa && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs space-y-4">
          <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-sm">
                Previsualización: {nombreArchivo} ({previa.totalFilas} filas)
              </h2>
              <p className="text-xs text-slate-300">
                Válidas: <strong className="text-emerald-400">{previa.validas}</strong> · Con error:{" "}
                <strong className="text-red-400">{previa.conErrores}</strong>
              </p>
            </div>
            <button
              type="button"
              disabled={confirmando || previa.validas === 0}
              onClick={handleConfirmar}
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {confirmando
                ? "Persistiendo lote..."
                : `Confirmar y Guardar ${previa.validas} Válida(s)`}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                  <th className="p-3 text-center">Línea</th>
                  <th className="p-3 text-center">Estado</th>
                  <th className="p-3">DJ / Año</th>
                  <th className="p-3">Instrumento</th>
                  <th className="p-3">Secuencia</th>
                  <th className="p-3 text-right">Σ Fact. 8-16</th>
                  <th className="p-3">Observación / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {previa.filas.map((f) => (
                  <tr key={f.linea} className={f.valida ? "bg-emerald-50/30" : "bg-red-50/60"}>
                    <td className="p-3 text-center font-mono">{f.linea}</td>
                    <td className="p-3 text-center">
                      {f.valida ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          VÁLIDA
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">
                          ERROR
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-semibold">
                      {f.tipo_dj} · {f.ejercicio}
                    </td>
                    <td className="p-3 font-bold">{f.instrumento}</td>
                    <td className="p-3 font-mono">{f.secuencia_evento}</td>
                    <td className="p-3 text-right font-mono font-bold">
                      {formatearFactor8(f.suma8a16)}
                    </td>
                    <td className="p-3 text-red-700">
                      {f.valida ? (
                        <span className="text-emerald-700 font-medium">Lista para persistir</span>
                      ) : (
                        f.errores.join(" ")
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CargaMasivaPage() {
  return <AppShell>{(perfil) => <CargaMasivaContenido perfil={perfil} />}</AppShell>;
}
