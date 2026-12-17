import { describe, expect, it } from "vitest";
import {
  calcularFactoresDesdeMontos,
  ErrorValidacionTributaria,
  validarFactores,
} from "../motor-calculo";
import { parsearYValidarCsv, sanitizarCeldaTexto } from "../csv-parser";
import {
  puedeModificarCalificacion,
  puedeVerAuditoriaDeCorredora,
  type PerfilUsuario,
} from "../rbac";

describe("Motor de Cálculo Tributario nuam Exchange (DJ 1948 / DJ 1922)", () => {
  it("Prueba 1: Convierte montos a factores al 8vo decimal con caso oficial HDU", () => {
    // Caso de prueba oficial nuam: Dividendo $368.745.318 (cols 8, 9, 11)
    const factores = calcularFactoresDesdeMontos({
      8: 192770580,
      9: 64161878,
      11: 111812860,
    });

    expect(factores[8]).toBeCloseTo(0.52277431, 8);
    expect(factores[9]).toBeCloseTo(0.17400052, 8);
    expect(factores[11]).toBeCloseTo(0.30322517, 8);

    const val = validarFactores(factores);
    expect(val.valido).toBe(true);
    expect(val.suma8a16).toBeCloseTo(1.0, 8);
  });

  it("Prueba 2: Rechaza suma de Factores 8 al 16 > 1.00000000 al 8vo decimal", () => {
    const val = validarFactores({
      8: 0.50000001,
      9: 0.50000000,
    });

    expect(val.valido).toBe(false);
    expect(val.suma8a16).toBeCloseTo(1.00000001, 8);
    expect(val.errores[0]).toContain("Regla crítica violada");
  });

  it("Prueba 3: Lanza error cuando las columnas base 8..19 suman cero", () => {
    expect(() => calcularFactoresDesdeMontos({ 20: 50000 })).toThrow(
      ErrorValidacionTributaria
    );
  });
});

describe("Carga Masiva CSV y Seguridad OWASP", () => {
  it("Prueba 4: Parsea CSV con previsualización separando filas válidas y con error", () => {
    const csv = [
      "tipo_dj,ejercicio,mercado,instrumento,fecha_pago,secuencia_evento,descripcion,dividendo,c8,c9,c11",
      "DJ1948,2025,AC,CHILE,2025-04-28,10004501,OK,1000,0.5,0.2,0.3",
      "DJ1922,2025,FI,FONDO_X,2025-05-01,10004502,EXCESO,1000,0.8,0.3,0.1",
    ].join("\n");

    const previa = parsearYValidarCsv(csv, "FACTORES");
    expect(previa.totalFilas).toBe(2);
    expect(previa.validas).toBe(1);
    expect(previa.conErrores).toBe(1);
    expect(previa.filas[0].valida).toBe(true);
    expect(previa.filas[1].valida).toBe(false);
  });

  it("Prueba 5: Neutraliza fórmulas peligrosas (CSV Injection OWASP)", () => {
    expect(sanitizarCeldaTexto("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizarCeldaTexto("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizarCeldaTexto("FALABELLA")).toBe("FALABELLA");
  });
});

describe("Control de Acceso RBAC y Aislamiento por Corredora", () => {
  const corredorA: PerfilUsuario = {
    id: "u1",
    email: "corredor_a@nuam.cl",
    nombre_completo: "Corredor A",
    rol: "CORREDOR_BOLSA",
    corredora_id: "corr-a",
  };

  const adminBolsa: PerfilUsuario = {
    id: "u2",
    email: "admin@nuam.cl",
    nombre_completo: "Admin Bolsa",
    rol: "ADMIN_BOLSA",
    corredora_id: null,
  };

  it("Prueba 6: Aísla modificaciones y auditoría entre corredoras (Corredor vs Admin Bolsa)", () => {
    // Corredor A solo modifica y audita su propia corredora
    expect(puedeModificarCalificacion(corredorA, "corr-a")).toBe(true);
    expect(puedeModificarCalificacion(corredorA, "corr-b")).toBe(false);
    expect(puedeModificarCalificacion(corredorA, null)).toBe(false);
    expect(puedeVerAuditoriaDeCorredora(corredorA, "corr-a")).toBe(true);
    expect(puedeVerAuditoriaDeCorredora(corredorA, "corr-b")).toBe(false);

    // Administrador Bolsa tiene visibilidad global
    expect(puedeModificarCalificacion(adminBolsa, "corr-b")).toBe(true);
    expect(puedeVerAuditoriaDeCorredora(adminBolsa, "corr-b")).toBe(true);
  });
});
