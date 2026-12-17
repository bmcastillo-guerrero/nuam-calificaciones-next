import { TODAS_LAS_COLUMNAS } from "./columnas-dj";
import {
  calcularFactoresDesdeMontos,
  ErrorValidacionTributaria,
  validarFactores,
} from "./motor-calculo";

export type ModoCargaCsv = "MONTOS" | "FACTORES";

export interface FilaCsvPrevia {
  linea: number;
  valida: boolean;
  errores: string[];
  tipo_dj: "DJ1948" | "DJ1922";
  ejercicio: number;
  mercado_codigo: string;
  instrumento: string;
  fecha_pago: string;
  secuencia_evento: number;
  descripcion: string;
  dividendo: number;
  suma8a16: number;
  montos: Record<number, number>;
  factores: Record<number, number>;
}

export interface ResultadoPreviaCsv {
  totalFilas: number;
  validas: number;
  conErrores: number;
  filas: FilaCsvPrevia[];
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Sanitiza texto proveniente de CSV para prevenir ataques de CSV Formula Injection (OWASP).
 */
export function sanitizarCeldaTexto(valor: string): string {
  const limpio = valor.trim();
  if (!limpio) return "";
  if (FORMULA_PREFIX.test(limpio)) {
    return `'${limpio}`;
  }
  return limpio;
}

function parsearNumero(raw: string | undefined): number {
  if (!raw || !raw.trim()) return 0;
  // Soporta punto decimal o coma decimal chilena si viene sin separador de miles
  const norm = raw.trim().replace(/\s+/g, "").replace(",", ".");
  const num = Number(norm);
  return num;
}

function detectarSeparador(primeraLinea: string): string {
  const comas = (primeraLinea.match(/,/g) || []).length;
  const puntosYComa = (primeraLinea.match(/;/g) || []).length;
  return puntosYComa > comas ? ";" : ",";
}

/**
 * Parsea un archivo CSV de calificaciones tributarias, valida cada fila
 * (campos requeridos, conversión montos->factores y regla suma Factores 8..16 <= 1)
 * y genera la previsualización previa a la persistencia en Supabase.
 */
export function parsearYValidarCsv(
  contenidoCsv: string,
  modo: ModoCargaCsv
): ResultadoPreviaCsv {
  const lineasRaw = contenidoCsv
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lineasRaw.length < 2) {
    throw new ErrorValidacionTributaria(
      "El archivo CSV debe incluir fila de encabezados y al menos 1 registro."
    );
  }

  const sep = detectarSeparador(lineasRaw[0]);
  const headers = lineasRaw[0].split(sep).map((h) => h.trim().toLowerCase());

  const idxOf = (alias: string[]) => headers.findIndex((h) => alias.includes(h));

  const iTipoDj = idxOf(["tipo_dj", "dj"]);
  const iEjercicio = idxOf(["ejercicio", "anio", "año"]);
  const iMercado = idxOf(["mercado", "mercado_codigo"]);
  const iInstrumento = idxOf(["instrumento", "nemotecnico"]);
  const iFecha = idxOf(["fecha_pago", "fecha"]);
  const iSecuencia = idxOf(["secuencia", "secuencia_evento"]);
  const iDescripcion = idxOf(["descripcion", "detalle"]);
  const iDividendo = idxOf(["dividendo", "monto_total"]);

  if (iEjercicio < 0 || iMercado < 0 || iInstrumento < 0 || iFecha < 0 || iSecuencia < 0) {
    throw new ErrorValidacionTributaria(
      "Faltan columnas obligatorias en el CSV (ejercicio, mercado, instrumento, fecha_pago, secuencia_evento)."
    );
  }

  const colIndices: Record<number, number> = {};
  for (const col of TODAS_LAS_COLUMNAS) {
    const idx = headers.findIndex(
      (h) =>
        h === `c${col}` ||
        h === `col_${col}` ||
        h === `factor_${col}` ||
        h === `monto_${col}` ||
        h === String(col)
    );
    if (idx >= 0) colIndices[col] = idx;
  }

  const filas: FilaCsvPrevia[] = [];

  for (let i = 1; i < lineasRaw.length; i++) {
    const celdas = lineasRaw[i].split(sep);
    const errores: string[] = [];

    const tipoDjRaw = (iTipoDj >= 0 ? celdas[iTipoDj] : "DJ1948")?.trim().toUpperCase();
    const tipo_dj = tipoDjRaw === "DJ1922" ? "DJ1922" : "DJ1948";
    if (iTipoDj >= 0 && tipoDjRaw !== "DJ1948" && tipoDjRaw !== "DJ1922") {
      errores.push(`tipo_dj inválido ('${tipoDjRaw}'), debe ser DJ1948 o DJ1922.`);
    }

    const ejercicio = Number(celdas[iEjercicio]?.trim());
    if (!Number.isInteger(ejercicio) || ejercicio < 2000 || ejercicio > 2100) {
      errores.push("Ejercicio debe ser un año válido entre 2000 y 2100.");
    }

    const mercado_codigo = sanitizarCeldaTexto(celdas[iMercado] ?? "").toUpperCase();
    if (!["AC", "CF", "FI", "RF"].includes(mercado_codigo)) {
      errores.push(`Mercado '${mercado_codigo}' no reconocido (use AC, CF, FI o RF).`);
    }

    const instrumento = sanitizarCeldaTexto(celdas[iInstrumento] ?? "").toUpperCase().slice(0, 40);
    if (!instrumento) {
      errores.push("Instrumento es obligatorio.");
    }

    const fecha_pago = sanitizarCeldaTexto(celdas[iFecha] ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha_pago)) {
      errores.push("fecha_pago debe tener formato YYYY-MM-DD.");
    }

    const secuencia_evento = Number(celdas[iSecuencia]?.trim());
    if (!Number.isInteger(secuencia_evento) || secuencia_evento <= 10000) {
      errores.push("secuencia_evento debe ser un entero mayor a 10000.");
    }

    const descripcion = sanitizarCeldaTexto(iDescripcion >= 0 ? celdas[iDescripcion] ?? "" : "").slice(0, 250);
    const dividendoRaw = iDividendo >= 0 ? parsearNumero(celdas[iDividendo]) : 0;
    const dividendo = Number.isFinite(dividendoRaw) && dividendoRaw >= 0 ? dividendoRaw : 0;

    const entradaCols: Record<number, number> = {};
    for (const col of TODAS_LAS_COLUMNAS) {
      const idx = colIndices[col];
      const val = idx !== undefined ? parsearNumero(celdas[idx]) : 0;
      if (!Number.isFinite(val) || val < 0) {
        errores.push(`Valor inválido o negativo en columna ${col}.`);
      } else {
        entradaCols[col] = val;
      }
    }

    let factores: Record<number, number> = {};
    let montos: Record<number, number> = {};
    let suma8a16 = 0;

    if (errores.length === 0) {
      try {
        if (modo === "MONTOS") {
          montos = entradaCols;
          factores = calcularFactoresDesdeMontos(montos);
        } else {
          factores = entradaCols;
        }
        const validacion = validarFactores(factores);
        suma8a16 = validacion.suma8a16;
        if (!validacion.valido) {
          errores.push(...validacion.errores);
        }
      } catch (err) {
        errores.push(err instanceof Error ? err.message : "Error de validación numérica.");
      }
    }

    filas.push({
      linea: i + 1,
      valida: errores.length === 0,
      errores,
      tipo_dj,
      ejercicio: Number.isFinite(ejercicio) ? ejercicio : 2025,
      mercado_codigo,
      instrumento,
      fecha_pago,
      secuencia_evento: Number.isFinite(secuencia_evento) ? secuencia_evento : 0,
      descripcion,
      dividendo,
      suma8a16,
      montos,
      factores,
    });
  }

  const validas = filas.filter((f) => f.valida).length;
  return {
    totalFilas: filas.length,
    validas,
    conErrores: filas.length - validas,
    filas,
  };
}

export function generarCsvEjemplo(conError = false): string {
  const headers = [
    "tipo_dj",
    "ejercicio",
    "mercado",
    "instrumento",
    "fecha_pago",
    "secuencia_evento",
    "descripcion",
    "dividendo",
    "c8",
    "c9",
    "c11",
    "c15",
    "c20",
  ].join(",");

  if (conError) {
    return [
      headers,
      "DJ1948,2025,AC,SQM-B,2025-05-20,10055001,Dividendo SQM válido,1000000,0.60000000,0.25000000,0.15000000,0,0",
      "DJ1948,2025,AC,COPEC,2025-05-22,10055002,Registro con suma > 1,1000000,0.75000000,0.35000000,0.10000000,0,0",
    ].join("\n");
  }

  return [
    headers,
    "DJ1948,2025,AC,ENELCHILE,2025-05-12,10044001,Dividendo Definitivo Enel Chile,25000000,0.55000000,0.25000000,0.20000000,0,0",
    "DJ1922,2025,CF,FM-RENTA-CLP,2025-06-01,10044002,Distribución Fondo Mutuo Renta,12000000,0.40000000,0.10000000,0.30000000,0.15000000,0.05000000",
  ].join("\n");
}
