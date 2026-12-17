import {
  COLUMNAS_BASE_8_19,
  COLUMNAS_TOPE_8_16,
  TODAS_LAS_COLUMNAS,
} from "./columnas-dj";

const ESCALA_FACTOR = 100_000_000n; // 10^8 (8vo decimal)
const ESCALA_MONTO = 10_000n;       // 10^4 (4 decimales en montos)

export class ErrorValidacionTributaria extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErrorValidacionTributaria";
  }
}

export function redondear8(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round((valor + Number.EPSILON) * 1e8) / 1e8;
}

export function formatearFactor8(valor: number): string {
  return redondear8(valor).toFixed(8);
}

function toBigIntScaled(valor: number, escala: bigint): bigint {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new ErrorValidacionTributaria("Los valores numéricos no pueden ser negativos ni inválidos.");
  }
  const factorNum = Number(escala);
  return BigInt(Math.round(valor * factorNum));
}

/**
 * Convierte montos de columnas 8..37 a factores redondeados al 8vo decimal.
 * Divisor: suma de montos de columnas 8..19, aplicando método de mayor resto
 * para garantizar precisión exacta sin descuadres de redondeo.
 */
export function calcularFactoresDesdeMontos(
  montos: Record<number, number>
): Record<number, number> {
  const montosScaled: Record<number, bigint> = {};
  for (const col of TODAS_LAS_COLUMNAS) {
    const val = montos[col] ?? 0;
    if (!Number.isFinite(val) || val < 0) {
      throw new ErrorValidacionTributaria(`El monto de la columna ${col} debe ser >= 0.`);
    }
    montosScaled[col] = toBigIntScaled(val, ESCALA_MONTO);
  }

  let base = 0n;
  for (const col of COLUMNAS_BASE_8_19) {
    base += montosScaled[col];
  }

  if (base <= 0n) {
    throw new ErrorValidacionTributaria(
      "Faltan montos en las columnas base 8 a 19 (la suma base es 0)."
    );
  }

  // Cociente truncado y residuo para mayor resto en columnas 8..19
  const factoresInt: Record<number, bigint> = {};
  const residuos: { col: number; rem: bigint }[] = [];
  let sumaBaseInt = 0n;

  for (const col of COLUMNAS_BASE_8_19) {
    const numerador = montosScaled[col] * ESCALA_FACTOR;
    const q = numerador / base;
    const rem = numerador % base;
    factoresInt[col] = q;
    residuos.push({ col, rem });
    sumaBaseInt += q;
  }

  const faltan = Number(ESCALA_FACTOR - sumaBaseInt);
  residuos.sort((a, b) => (a.rem > b.rem ? -1 : a.rem < b.rem ? 1 : a.col - b.col));
  for (let i = 0; i < faltan && i < residuos.length; i++) {
    factoresInt[residuos[i].col] += 1n;
  }

  // Columnas 20..37: redondeo half-up al 8vo decimal
  for (const col of TODAS_LAS_COLUMNAS) {
    if (COLUMNAS_BASE_8_19.includes(col)) continue;
    const numerador = montosScaled[col] * ESCALA_FACTOR;
    const q = numerador / base;
    const rem = numerador % base;
    factoresInt[col] = rem * 2n >= base ? q + 1n : q;
  }

  const resultado: Record<number, number> = {};
  for (const col of TODAS_LAS_COLUMNAS) {
    resultado[col] = Number(factoresInt[col]) / 1e8;
  }
  return resultado;
}

export interface ResumenValidacionFactores {
  valido: boolean;
  suma8a16: number;
  suma8a19: number;
  errores: string[];
}

/**
 * Valida regla crítica del negocio nuam Exchange:
 * - Cada factor debe estar en [0, 1] con máximo 8 decimales.
 * - La suma de los Factores 8 al 16 debe ser <= 1 (redondeado al 8vo decimal).
 */
export function validarFactores(
  factores: Record<number, number>
): ResumenValidacionFactores {
  const errores: string[] = [];

  for (const col of TODAS_LAS_COLUMNAS) {
    const f = factores[col] ?? 0;
    if (!Number.isFinite(f) || f < 0 || f > 1) {
      errores.push(`El factor de la columna ${col} debe estar entre 0 y 1.`);
      continue;
    }
    const red = redondear8(f);
    if (Math.abs(f - red) > 1e-11) {
      errores.push(`El factor de la columna ${col} excede 8 decimales.`);
    }
  }

  let suma8a16Int = 0n;
  for (const col of COLUMNAS_TOPE_8_16) {
    const f = factores[col] ?? 0;
    if (Number.isFinite(f) && f >= 0) {
      suma8a16Int += BigInt(Math.round(f * 1e8));
    }
  }

  let suma8a19Int = 0n;
  for (const col of COLUMNAS_BASE_8_19) {
    const f = factores[col] ?? 0;
    if (Number.isFinite(f) && f >= 0) {
      suma8a19Int += BigInt(Math.round(f * 1e8));
    }
  }

  const suma8a16 = Number(suma8a16Int) / 1e8;
  const suma8a19 = Number(suma8a19Int) / 1e8;

  if (suma8a16Int > ESCALA_FACTOR) {
    const exceso = Number(suma8a16Int - ESCALA_FACTOR) / 1e8;
    errores.push(
      `Regla crítica violada: la suma de Factores 8 al 16 es ${suma8a16.toFixed(8)} (> 1.00000000, exceso ${exceso.toFixed(8)}).`
    );
  }

  return {
    valido: errores.length === 0,
    suma8a16,
    suma8a19,
    errores,
  };
}
