"use client";

import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/client";
import { TODAS_LAS_COLUMNAS } from "./columnas-dj";
import type { PerfilUsuario } from "./rbac";
import type { FilaCsvPrevia, ModoCargaCsv } from "./csv-parser";

export interface CorredoraItem {
  id: string;
  codigo: string;
  rut: string;
  nombre: string;
  activa: boolean;
}

export interface CalificacionItem {
  id: string;
  corredora_id: string | null;
  corredora_nombre?: string | null;
  origen: "MANUAL" | "ARCHIVO" | "SISTEMA";
  tipo_dj: "DJ1948" | "DJ1922";
  ejercicio: number;
  mercado_codigo: "AC" | "CF" | "FI" | "RF";
  instrumento: string;
  fecha_pago: string;
  descripcion: string;
  secuencia_evento: number;
  dividendo: number;
  valor_historico: number | null;
  factor_actualizacion: number;
  isfut: boolean;
  inscrito: boolean;
  monto_total_certificado: number | null;
  metodo: "MONTOS" | "FACTORES";
  estado: "ACTIVA" | "ELIMINADA";
  creado_en: string;
  montos: Record<number, number>;
  factores: Record<number, number>;
}

export interface LogAuditoriaItem {
  id: string;
  corredora_id: string | null;
  corredora_nombre?: string | null;
  usuario_email: string;
  rol_usuario: string;
  accion: "CREAR" | "EDITAR" | "ELIMINAR" | "CARGA_CSV" | "LOGIN" | "ADMIN";
  entidad: string;
  entidad_id: string;
  detalle: Record<string, unknown>;
  creado_en: string;
}

const DEMO_STORAGE_KEY = "nuam_demo_state_v1";
const DEMO_USER_KEY = "nuam_demo_perfil_v1";

export const DEMO_CORREDORAS: CorredoraItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    codigo: "CORR-A",
    rut: "76.111.222-3",
    nombre: "Corredora Santiago Sur S.A.",
    activa: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    codigo: "CORR-B",
    rut: "76.333.444-5",
    nombre: "Corredora Andes Capital Ltda.",
    activa: true,
  },
];

export const DEMO_PERFILES: PerfilUsuario[] = [
  {
    id: "u-corredor-a",
    email: "corredor_a@nuam-demo.cl",
    nombre_completo: "Bryan Castillo (Corredora Santiago Sur)",
    rol: "CORREDOR_BOLSA",
    corredora_id: "11111111-1111-4111-8111-111111111111",
    corredora_nombre: "Corredora Santiago Sur S.A.",
  },
  {
    id: "u-corredor-b",
    email: "corredor_b@nuam-demo.cl",
    nombre_completo: "Operador (Corredora Andes Capital)",
    rol: "CORREDOR_BOLSA",
    corredora_id: "22222222-2222-4222-8222-222222222222",
    corredora_nombre: "Corredora Andes Capital Ltda.",
  },
  {
    id: "u-admin",
    email: "admin@nuam-demo.cl",
    nombre_completo: "Administrador Bolsa nuam Exchange",
    rol: "ADMIN_BOLSA",
    corredora_id: null,
    corredora_nombre: "Bolsa de Comercio de Santiago (Global)",
  },
];

function emptyCols(): Record<number, number> {
  const res: Record<number, number> = {};
  for (const c of TODAS_LAS_COLUMNAS) res[c] = 0;
  return res;
}

function seedDemoState() {
  const c1Montos = { ...emptyCols(), 8: 192770580, 9: 64161878, 11: 111812860 };
  const c1Fact = { ...emptyCols(), 8: 0.52277431, 9: 0.17400052, 11: 0.30322517 };

  const c2Montos = { ...emptyCols(), 8: 100000000, 11: 25000000 };
  const c2Fact = { ...emptyCols(), 8: 0.8, 11: 0.2 };

  const c3Fact = { ...emptyCols(), 8: 0.65, 15: 0.25, 22: 0.1 };

  const calificaciones: CalificacionItem[] = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
      corredora_id: null,
      corredora_nombre: "Bolsa (Sistema)",
      origen: "SISTEMA",
      tipo_dj: "DJ1948",
      ejercicio: 2025,
      mercado_codigo: "AC",
      instrumento: "CHILE",
      fecha_pago: "2025-04-28",
      descripcion: "Dividendo Ordinario N° 112 Banco de Chile (Referencia Oficial HDU)",
      secuencia_evento: 10004501,
      dividendo: 368745318,
      valor_historico: 368745318,
      factor_actualizacion: 1,
      isfut: false,
      inscrito: true,
      monto_total_certificado: 368745318,
      metodo: "MONTOS",
      estado: "ACTIVA",
      creado_en: "2025-04-28T10:00:00Z",
      montos: c1Montos,
      factores: c1Fact,
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
      corredora_id: "11111111-1111-4111-8111-111111111111",
      corredora_nombre: "Corredora Santiago Sur S.A.",
      origen: "MANUAL",
      tipo_dj: "DJ1948",
      ejercicio: 2025,
      mercado_codigo: "AC",
      instrumento: "FALABELLA",
      fecha_pago: "2025-05-15",
      descripcion: "Dividendo Provisorio Falabella S.A.",
      secuencia_evento: 10008812,
      dividendo: 125000000,
      valor_historico: 125000000,
      factor_actualizacion: 1,
      isfut: false,
      inscrito: true,
      monto_total_certificado: 125000000,
      metodo: "MONTOS",
      estado: "ACTIVA",
      creado_en: "2025-05-15T14:22:00Z",
      montos: c2Montos,
      factores: c2Fact,
    },
    {
      id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc1",
      corredora_id: "22222222-2222-4222-8222-222222222222",
      corredora_nombre: "Corredora Andes Capital Ltda.",
      origen: "MANUAL",
      tipo_dj: "DJ1922",
      ejercicio: 2025,
      mercado_codigo: "FI",
      instrumento: "CFI-BICE-RENTA",
      fecha_pago: "2025-06-10",
      descripcion: "Distribución Fondo Inversión Renta Comercial",
      secuencia_evento: 10009940,
      dividendo: 80000000,
      valor_historico: 80000000,
      factor_actualizacion: 1,
      isfut: true,
      inscrito: true,
      monto_total_certificado: 80000000,
      metodo: "FACTORES",
      estado: "ACTIVA",
      creado_en: "2025-06-10T11:05:00Z",
      montos: emptyCols(),
      factores: c3Fact,
    },
  ];

  const logs: LogAuditoriaItem[] = [
    {
      id: "log-1",
      corredora_id: "11111111-1111-4111-8111-111111111111",
      corredora_nombre: "Corredora Santiago Sur S.A.",
      usuario_email: "corredor_a@nuam-demo.cl",
      rol_usuario: "CORREDOR_BOLSA",
      accion: "CREAR",
      entidad: "calificacion",
      entidad_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
      detalle: { instrumento: "FALABELLA", tipo_dj: "DJ1948", metodo: "MONTOS", suma_8_16: 1.0 },
      creado_en: "2025-05-15T14:22:00Z",
    },
    {
      id: "log-2",
      corredora_id: "22222222-2222-4222-8222-222222222222",
      corredora_nombre: "Corredora Andes Capital Ltda.",
      usuario_email: "corredor_b@nuam-demo.cl",
      rol_usuario: "CORREDOR_BOLSA",
      accion: "CREAR",
      entidad: "calificacion",
      entidad_id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc1",
      detalle: { instrumento: "CFI-BICE-RENTA", tipo_dj: "DJ1922", metodo: "FACTORES", suma_8_16: 0.9 },
      creado_en: "2025-06-10T11:05:00Z",
    },
  ];

  return { calificaciones, logs };
}

function getDemoStore(): { calificaciones: CalificacionItem[]; logs: LogAuditoriaItem[] } {
  if (typeof window === "undefined") return seedDemoState();
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  if (!raw) {
    const initial = seedDemoState();
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(raw);
}

function saveDemoStore(store: { calificaciones: CalificacionItem[]; logs: LogAuditoriaItem[] }) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  }
}

export async function obtenerPerfilActual(): Promise<PerfilUsuario | null> {
  if (!isSupabaseConfigured()) {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(DEMO_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  const supabase = createClient();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) return null;

  const { data: perfil, error: perfilErr } = await supabase
    .from("perfiles_usuario")
    .select("id, email, nombre_completo, rol, corredora_id")
    .eq("id", user.id)
    .maybeSingle();

  if (perfilErr) {
    throw new Error(`Error leyendo perfil RLS: ${perfilErr.message}`);
  }
  if (!perfil) {
    throw new Error(
      `El usuario ${user.email ?? user.id} inició sesión en Auth, pero aún no tiene fila en public.perfiles_usuario.`
    );
  }

  let corredoraNombre: string | null =
    perfil.rol === "ADMIN_BOLSA" ? "Bolsa nuam (Global)" : null;
  if (perfil.corredora_id) {
    const { data: corr } = await supabase
      .from("corredoras")
      .select("nombre")
      .eq("id", perfil.corredora_id)
      .maybeSingle();
    if (corr?.nombre) corredoraNombre = corr.nombre;
  }

  return {
    id: perfil.id,
    email: perfil.email,
    nombre_completo: perfil.nombre_completo,
    rol: perfil.rol,
    corredora_id: perfil.corredora_id,
    corredora_nombre: corredoraNombre,
  };
}

export function iniciarSesionDemo(perfilId: string) {
  const perfil = DEMO_PERFILES.find((p) => p.id === perfilId) ?? DEMO_PERFILES[0];
  window.localStorage.setItem(DEMO_USER_KEY, JSON.stringify(perfil));
  const store = getDemoStore();
  store.logs.unshift({
    id: `log-${Date.now()}`,
    corredora_id: perfil.corredora_id,
    corredora_nombre: perfil.corredora_nombre ?? "Bolsa (Global)",
    usuario_email: perfil.email,
    rol_usuario: perfil.rol,
    accion: "LOGIN",
    entidad: "sesion",
    entidad_id: perfil.id,
    detalle: { modo: "Previsualización Local" },
    creado_en: new Date().toISOString(),
  });
  saveDemoStore(store);
}

export async function cerrarSesion() {
  if (!isSupabaseConfigured()) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_USER_KEY);
    }
    return;
  }
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function listarCalificaciones(perfil: PerfilUsuario): Promise<CalificacionItem[]> {
  if (!isSupabaseConfigured()) {
    const store = getDemoStore();
    return store.calificaciones.filter((c) => {
      if (c.estado !== "ACTIVA") return false;
      if (perfil.rol === "ADMIN_BOLSA") return true;
      return c.corredora_id === perfil.corredora_id || (c.origen === "SISTEMA" && c.corredora_id === null);
    });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("calificaciones")
    .select("*, corredoras(nombre), calificacion_columnas(columna_numero, monto, factor)")
    .eq("estado", "ACTIVA")
    .order("ejercicio", { ascending: false })
    .order("instrumento", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const montos = emptyCols();
    const factores = emptyCols();
    const cols = (row.calificacion_columnas ?? []) as {
      columna_numero: number;
      monto: number | null;
      factor: number;
    }[];
    for (const col of cols) {
      montos[col.columna_numero] = col.monto ?? 0;
      factores[col.columna_numero] = Number(col.factor);
    }
    const corr = row.corredoras as unknown as { nombre?: string } | null;
    return {
      ...row,
      corredora_nombre: corr?.nombre ?? (row.origen === "SISTEMA" ? "Bolsa (Sistema)" : null),
      dividendo: Number(row.dividendo),
      valor_historico: row.valor_historico !== null ? Number(row.valor_historico) : null,
      factor_actualizacion: Number(row.factor_actualizacion),
      monto_total_certificado: row.monto_total_certificado !== null ? Number(row.monto_total_certificado) : null,
      montos,
      factores,
    } as CalificacionItem;
  });
}

export async function obtenerCalificacionPorId(
  perfil: PerfilUsuario,
  id: string
): Promise<CalificacionItem | null> {
  const todas = await listarCalificaciones(perfil);
  return todas.find((c) => c.id === id) ?? null;
}

export interface GuardarCalificacionInput {
  id?: string;
  tipo_dj: "DJ1948" | "DJ1922";
  ejercicio: number;
  mercado_codigo: "AC" | "CF" | "FI" | "RF";
  instrumento: string;
  fecha_pago: string;
  descripcion: string;
  secuencia_evento: number;
  dividendo: number;
  valor_historico: number | null;
  factor_actualizacion: number;
  isfut: boolean;
  inscrito: boolean;
  metodo: "MONTOS" | "FACTORES";
  montos: Record<number, number>;
  factores: Record<number, number>;
  corredora_id_objetivo?: string | null;
}

export async function guardarCalificacionManual(
  perfil: PerfilUsuario,
  input: GuardarCalificacionInput
): Promise<string> {
  const corredoraDestino =
    perfil.rol === "ADMIN_BOLSA"
      ? input.corredora_id_objetivo || DEMO_CORREDORAS[0].id
      : perfil.corredora_id;

  if (!corredoraDestino) {
    throw new Error("El usuario debe pertenecer a una corredora para guardar calificaciones.");
  }

  if (!isSupabaseConfigured()) {
    const store = getDemoStore();
    const corrObj = DEMO_CORREDORAS.find((c) => c.id === corredoraDestino);
    const id = input.id || `cal-${Date.now()}`;
    const registro: CalificacionItem = {
      id,
      corredora_id: corredoraDestino,
      corredora_nombre: corrObj?.nombre ?? "Corredora",
      origen: "MANUAL",
      tipo_dj: input.tipo_dj,
      ejercicio: input.ejercicio,
      mercado_codigo: input.mercado_codigo,
      instrumento: input.instrumento.toUpperCase(),
      fecha_pago: input.fecha_pago,
      descripcion: input.descripcion,
      secuencia_evento: input.secuencia_evento,
      dividendo: input.dividendo,
      valor_historico: input.valor_historico,
      factor_actualizacion: input.factor_actualizacion,
      isfut: input.isfut,
      inscrito: input.inscrito,
      monto_total_certificado: input.dividendo,
      metodo: input.metodo,
      estado: "ACTIVA",
      creado_en: new Date().toISOString(),
      montos: input.montos,
      factores: input.factores,
    };

    if (input.id) {
      const idx = store.calificaciones.findIndex((c) => c.id === input.id);
      if (idx >= 0) store.calificaciones[idx] = registro;
    } else {
      store.calificaciones.unshift(registro);
    }

    store.logs.unshift({
      id: `log-${Date.now()}`,
      corredora_id: corredoraDestino,
      corredora_nombre: corrObj?.nombre ?? "Corredora",
      usuario_email: perfil.email,
      rol_usuario: perfil.rol,
      accion: input.id ? "EDITAR" : "CREAR",
      entidad: "calificacion",
      entidad_id: id,
      detalle: {
        instrumento: registro.instrumento,
        tipo_dj: registro.tipo_dj,
        ejercicio: registro.ejercicio,
        metodo: registro.metodo,
      },
      creado_en: new Date().toISOString(),
    });
    saveDemoStore(store);
    return id;
  }

  const supabase = createClient();
  const payload = {
    corredora_id: corredoraDestino,
    origen: "MANUAL",
    tipo_dj: input.tipo_dj,
    ejercicio: input.ejercicio,
    mercado_codigo: input.mercado_codigo,
    instrumento: input.instrumento.toUpperCase(),
    fecha_pago: input.fecha_pago,
    descripcion: input.descripcion,
    secuencia_evento: input.secuencia_evento,
    dividendo: input.dividendo,
    valor_historico: input.valor_historico,
    factor_actualizacion: input.factor_actualizacion,
    isfut: input.isfut,
    inscrito: input.inscrito,
    monto_total_certificado: input.dividendo,
    metodo: input.metodo,
    estado: "ACTIVA",
    creado_por: perfil.id,
  };

  let calId = input.id;
  if (calId) {
    const { error } = await supabase.from("calificaciones").update(payload).eq("id", calId);
    if (error) throw new Error(error.message);
    await supabase.from("calificacion_columnas").delete().eq("calificacion_id", calId);
  } else {
    const { data, error } = await supabase
      .from("calificaciones")
      .insert(payload)
      .select("id")
      .single();
    if (error) {
      if (error.message.includes("calificacion_llave_unica")) {
        throw new Error(
          "Ya existe una calificación registrada para esa corredora, ejercicio, mercado, instrumento y secuencia de evento."
        );
      }
      throw new Error(error.message);
    }
    calId = data.id;
  }

  const colsPayload = TODAS_LAS_COLUMNAS.filter(
    (col) => (input.factores[col] ?? 0) > 0 || (input.montos[col] ?? 0) > 0
  ).map((col) => ({
    calificacion_id: calId!,
    columna_numero: col,
    monto: input.metodo === "MONTOS" ? input.montos[col] ?? 0 : null,
    factor: input.factores[col] ?? 0,
  }));

  if (colsPayload.length > 0) {
    const { error: colErr } = await supabase.from("calificacion_columnas").insert(colsPayload);
    if (colErr) throw new Error(colErr.message);
  }

  await supabase.from("log_auditoria").insert({
    corredora_id: corredoraDestino,
    usuario_id: perfil.id,
    usuario_email: perfil.email,
    rol_usuario: perfil.rol,
    accion: input.id ? "EDITAR" : "CREAR",
    entidad: "calificacion",
    entidad_id: calId!,
    detalle: {
      instrumento: payload.instrumento,
      tipo_dj: payload.tipo_dj,
      ejercicio: payload.ejercicio,
      metodo: payload.metodo,
    },
  });

  return calId!;
}

export async function eliminarCalificacionLogica(
  perfil: PerfilUsuario,
  cal: CalificacionItem
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = getDemoStore();
    const target = store.calificaciones.find((c) => c.id === cal.id);
    if (target) target.estado = "ELIMINADA";
    store.logs.unshift({
      id: `log-${Date.now()}`,
      corredora_id: cal.corredora_id,
      corredora_nombre: cal.corredora_nombre ?? "Corredora",
      usuario_email: perfil.email,
      rol_usuario: perfil.rol,
      accion: "ELIMINAR",
      entidad: "calificacion",
      entidad_id: cal.id,
      detalle: { instrumento: cal.instrumento, ejercicio: cal.ejercicio },
      creado_en: new Date().toISOString(),
    });
    saveDemoStore(store);
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("calificaciones")
    .update({ estado: "ELIMINADA" })
    .eq("id", cal.id);
  if (error) throw new Error(error.message);

  await supabase.from("log_auditoria").insert({
    corredora_id: cal.corredora_id,
    usuario_id: perfil.id,
    usuario_email: perfil.email,
    rol_usuario: perfil.rol,
    accion: "ELIMINAR",
    entidad: "calificacion",
    entidad_id: cal.id,
    detalle: { instrumento: cal.instrumento, ejercicio: cal.ejercicio },
  });
}

export async function confirmarLoteCsv(
  perfil: PerfilUsuario,
  nombreArchivo: string,
  modo: ModoCargaCsv,
  filasValidas: FilaCsvPrevia[],
  totalErrores: number
): Promise<number> {
  const corredoraDestino = perfil.corredora_id ?? DEMO_CORREDORAS[0].id;
  if (filasValidas.length === 0) {
    throw new Error("No hay filas válidas para confirmar en el lote.");
  }

  if (!isSupabaseConfigured()) {
    const store = getDemoStore();
    const corrObj = DEMO_CORREDORAS.find((c) => c.id === corredoraDestino);
    for (const f of filasValidas) {
      store.calificaciones.unshift({
        id: `csv-${Date.now()}-${f.linea}`,
        corredora_id: corredoraDestino,
        corredora_nombre: corrObj?.nombre ?? "Corredora",
        origen: "ARCHIVO",
        tipo_dj: f.tipo_dj,
        ejercicio: f.ejercicio,
        mercado_codigo: f.mercado_codigo as "AC" | "CF" | "FI" | "RF",
        instrumento: f.instrumento,
        fecha_pago: f.fecha_pago,
        descripcion: f.descripcion,
        secuencia_evento: f.secuencia_evento,
        dividendo: f.dividendo,
        valor_historico: f.dividendo,
        factor_actualizacion: 1,
        isfut: false,
        inscrito: true,
        monto_total_certificado: f.dividendo,
        metodo: modo,
        estado: "ACTIVA",
        creado_en: new Date().toISOString(),
        montos: f.montos,
        factores: f.factores,
      });
    }
    store.logs.unshift({
      id: `log-${Date.now()}`,
      corredora_id: corredoraDestino,
      corredora_nombre: corrObj?.nombre ?? "Corredora",
      usuario_email: perfil.email,
      rol_usuario: perfil.rol,
      accion: "CARGA_CSV",
      entidad: "lote_carga",
      entidad_id: `lote-${Date.now()}`,
      detalle: {
        archivo: nombreArchivo,
        modo,
        insertadas: filasValidas.length,
        rechazadas: totalErrores,
      },
      creado_en: new Date().toISOString(),
    });
    saveDemoStore(store);
    return filasValidas.length;
  }

  const supabase = createClient();
  const { data: lote, error: loteErr } = await supabase
    .from("lotes_carga")
    .insert({
      corredora_id: corredoraDestino,
      usuario_id: perfil.id,
      tipo: modo === "MONTOS" ? "ARCHIVO_MONTOS" : "ARCHIVO_FACTORES",
      archivo_nombre: nombreArchivo,
      estado: "CONFIRMADO",
      lineas_ok: filasValidas.length,
      lineas_error: totalErrores,
      previsualizacion: { total: filasValidas.length + totalErrores },
    })
    .select("id")
    .single();
  if (loteErr) throw new Error(loteErr.message);

  for (const f of filasValidas) {
    const { data: cal, error: calErr } = await supabase
      .from("calificaciones")
      .insert({
        corredora_id: corredoraDestino,
        origen: "ARCHIVO",
        tipo_dj: f.tipo_dj,
        ejercicio: f.ejercicio,
        mercado_codigo: f.mercado_codigo,
        instrumento: f.instrumento,
        fecha_pago: f.fecha_pago,
        descripcion: f.descripcion,
        secuencia_evento: f.secuencia_evento,
        dividendo: f.dividendo,
        valor_historico: f.dividendo,
        factor_actualizacion: 1,
        isfut: false,
        inscrito: true,
        monto_total_certificado: f.dividendo,
        metodo: modo,
        estado: "ACTIVA",
        lote_id: lote.id,
        creado_por: perfil.id,
      })
      .select("id")
      .single();
    if (calErr) throw new Error(`Línea ${f.linea}: ${calErr.message}`);

    const cols = TODAS_LAS_COLUMNAS.filter(
      (c) => (f.factores[c] ?? 0) > 0 || (f.montos[c] ?? 0) > 0
    ).map((c) => ({
      calificacion_id: cal.id,
      columna_numero: c,
      monto: modo === "MONTOS" ? f.montos[c] ?? 0 : null,
      factor: f.factores[c] ?? 0,
    }));
    if (cols.length > 0) {
      const { error: colErr } = await supabase.from("calificacion_columnas").insert(cols);
      if (colErr) throw new Error(`Línea ${f.linea}: ${colErr.message}`);
    }
  }

  await supabase.from("log_auditoria").insert({
    corredora_id: corredoraDestino,
    usuario_id: perfil.id,
    usuario_email: perfil.email,
    rol_usuario: perfil.rol,
    accion: "CARGA_CSV",
    entidad: "lote_carga",
    entidad_id: lote.id,
    detalle: { archivo: nombreArchivo, modo, insertadas: filasValidas.length, rechazadas: totalErrores },
  });

  return filasValidas.length;
}

export async function listarAuditoria(perfil: PerfilUsuario): Promise<LogAuditoriaItem[]> {
  if (!isSupabaseConfigured()) {
    const store = getDemoStore();
    return store.logs.filter((l) => {
      if (perfil.rol === "ADMIN_BOLSA") return true;
      return l.corredora_id === perfil.corredora_id;
    });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("log_auditoria")
    .select("*, corredoras(nombre)")
    .order("creado_en", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const corr = row.corredoras as unknown as { nombre?: string } | null;
    return {
      ...row,
      corredora_nombre: corr?.nombre ?? "Bolsa (Global)",
    } as LogAuditoriaItem;
  });
}

export async function listarCorredoras(perfil: PerfilUsuario): Promise<CorredoraItem[]> {
  if (!isSupabaseConfigured()) {
    if (perfil.rol === "ADMIN_BOLSA") return DEMO_CORREDORAS;
    return DEMO_CORREDORAS.filter((c) => c.id === perfil.corredora_id);
  }
  const supabase = createClient();
  const { data, error } = await supabase.from("corredoras").select("*").order("codigo");
  if (error) throw new Error(error.message);
  return (data ?? []) as CorredoraItem[];
}
