import { z } from "zod";

export const calificacionManualSchema = z.object({
  tipo_dj: z.enum(["DJ1948", "DJ1922"]),
  ejercicio: z.coerce.number().int().min(2000).max(2100),
  mercado_codigo: z.enum(["AC", "CF", "FI", "RF"]),
  instrumento: z.string().trim().min(1, "El instrumento es obligatorio").max(40),
  fecha_pago: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)"),
  secuencia_evento: z.coerce.number().int().min(10001, "La secuencia debe ser mayor a 10000"),
  descripcion: z.string().trim().max(250).optional().default(""),
  dividendo: z.coerce.number().min(0).default(0),
  valor_historico: z.coerce.number().min(0).nullable().optional(),
  factor_actualizacion: z.coerce.number().min(0).default(1),
  isfut: z.boolean().default(false),
  inscrito: z.boolean().default(true),
  metodo: z.enum(["MONTOS", "FACTORES"]),
});
