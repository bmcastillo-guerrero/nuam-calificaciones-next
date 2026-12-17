-- =============================================================================
-- nuam Exchange · Mantenedor de Calificaciones Tributarias (TIHV43 / TIHI43)
-- Script DDL + Seguridad RLS (Row Level Security) para Supabase (PostgreSQL)
-- Cumplimiento: OWASP, RBAC, Ley N° 19.628, Ley N° 21.663 y Decreto N° 7
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. CORREDORAS DE BOLSA
CREATE TABLE IF NOT EXISTS public.corredoras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo varchar(20) NOT NULL UNIQUE,
  rut varchar(12) NOT NULL UNIQUE,
  nombre varchar(120) NOT NULL,
  activa boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- 2. PERFILES DE USUARIO (vinculado a Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.perfiles_usuario (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email varchar(255) NOT NULL UNIQUE,
  nombre_completo varchar(120) NOT NULL,
  rol text NOT NULL CHECK (rol IN ('CORREDOR_BOLSA', 'ADMIN_BOLSA')),
  corredora_id uuid REFERENCES public.corredoras(id) ON DELETE RESTRICT,
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT perfil_corredora_requerida CHECK (
    rol = 'ADMIN_BOLSA' OR corredora_id IS NOT NULL
  )
);

-- 3. MERCADOS BURSÁTILES
CREATE TABLE IF NOT EXISTS public.mercados (
  codigo varchar(4) PRIMARY KEY,
  nombre varchar(100) NOT NULL
);

-- 4. CATÁLOGO DE COLUMNAS DJ 1948 / DJ 1922 (Columnas 8 a 37)
CREATE TABLE IF NOT EXISTS public.columnas_dj (
  numero smallint PRIMARY KEY CHECK (numero BETWEEN 8 AND 37),
  descripcion varchar(250) NOT NULL,
  en_base_calculo boolean NOT NULL DEFAULT false,
  en_tope_suma boolean NOT NULL DEFAULT false
);

-- 5. LOTES DE CARGA (Manual / CSV Montos / CSV Factores)
CREATE TABLE IF NOT EXISTS public.lotes_carga (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corredora_id uuid NOT NULL REFERENCES public.corredoras(id) ON DELETE RESTRICT,
  usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  tipo text NOT NULL CHECK (tipo IN ('MANUAL', 'ARCHIVO_MONTOS', 'ARCHIVO_FACTORES')),
  archivo_nombre varchar(255) NOT NULL DEFAULT '',
  hash_sha256 varchar(64) NOT NULL DEFAULT '',
  estado text NOT NULL DEFAULT 'PREVIA' CHECK (estado IN ('PREVIA', 'CONFIRMADO', 'RECHAZADO')),
  lineas_ok integer NOT NULL DEFAULT 0 CHECK (lineas_ok >= 0),
  lineas_error integer NOT NULL DEFAULT 0 CHECK (lineas_error >= 0),
  previsualizacion jsonb NOT NULL DEFAULT '{}'::jsonb,
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- 6. CALIFICACIONES TRIBUTARIAS
CREATE TABLE IF NOT EXISTS public.calificaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corredora_id uuid REFERENCES public.corredoras(id) ON DELETE RESTRICT,
  origen text NOT NULL CHECK (origen IN ('MANUAL', 'ARCHIVO', 'SISTEMA')),
  tipo_dj text NOT NULL DEFAULT 'DJ1948' CHECK (tipo_dj IN ('DJ1948', 'DJ1922')),
  ejercicio smallint NOT NULL CHECK (ejercicio BETWEEN 2000 AND 2100),
  mercado_codigo varchar(4) NOT NULL REFERENCES public.mercados(codigo) ON DELETE RESTRICT,
  instrumento varchar(40) NOT NULL,
  fecha_pago date NOT NULL,
  descripcion varchar(250) NOT NULL DEFAULT '',
  secuencia_evento bigint NOT NULL CHECK (secuencia_evento > 10000),
  dividendo numeric(20,4) NOT NULL DEFAULT 0 CHECK (dividendo >= 0),
  valor_historico numeric(20,4) CHECK (valor_historico IS NULL OR valor_historico >= 0),
  factor_actualizacion numeric(14,8) NOT NULL DEFAULT 0 CHECK (factor_actualizacion >= 0),
  isfut boolean NOT NULL DEFAULT false,
  inscrito boolean NOT NULL DEFAULT true,
  monto_total_certificado numeric(20,4) CHECK (monto_total_certificado IS NULL OR monto_total_certificado >= 0),
  metodo text NOT NULL CHECK (metodo IN ('MONTOS', 'FACTORES')),
  estado text NOT NULL DEFAULT 'ACTIVA' CHECK (estado IN ('ACTIVA', 'ELIMINADA')),
  lote_id uuid REFERENCES public.lotes_carga(id) ON DELETE SET NULL,
  creado_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  creado_en timestamptz NOT NULL DEFAULT now(),
  modificado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calificacion_llave_unica UNIQUE NULLS NOT DISTINCT (
    corredora_id, ejercicio, mercado_codigo, instrumento, secuencia_evento
  ),
  CONSTRAINT calificacion_origen_corredora CHECK (
    (origen = 'SISTEMA' AND corredora_id IS NULL)
    OR (origen IN ('MANUAL', 'ARCHIVO') AND corredora_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_calificacion_busqueda
  ON public.calificaciones (corredora_id, ejercicio, mercado_codigo, estado);

-- 7. DETALLE DE FACTORES Y MONTOS POR COLUMNA (8 a 37)
CREATE TABLE IF NOT EXISTS public.calificacion_columnas (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  calificacion_id uuid NOT NULL REFERENCES public.calificaciones(id) ON DELETE CASCADE,
  columna_numero smallint NOT NULL REFERENCES public.columnas_dj(numero) ON DELETE RESTRICT,
  monto numeric(20,4) CHECK (monto IS NULL OR monto >= 0),
  factor numeric(9,8) NOT NULL CHECK (factor >= 0 AND factor <= 1),
  CONSTRAINT calificacion_columna_unica UNIQUE (calificacion_id, columna_numero)
);

-- 8. LOG DE AUDITORÍA INMUTABLE (Append-Only por Corredora)
CREATE TABLE IF NOT EXISTS public.log_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corredora_id uuid REFERENCES public.corredoras(id) ON DELETE RESTRICT,
  usuario_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  usuario_email varchar(255) NOT NULL,
  rol_usuario varchar(30) NOT NULL,
  accion text NOT NULL CHECK (accion IN ('CREAR', 'EDITAR', 'ELIMINAR', 'CARGA_CSV', 'LOGIN', 'ADMIN')),
  entidad text NOT NULL,
  entidad_id text NOT NULL DEFAULT '',
  detalle jsonb NOT NULL DEFAULT '{}'::jsonb,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_log_auditoria_corredora_fecha
  ON public.log_auditoria (corredora_id, creado_en DESC);

-- =============================================================================
-- TRIGGERS DE INTEGRIDAD Y REGLA CRÍTICA DE NEGOCIO
-- =============================================================================

CREATE OR REPLACE FUNCTION public.actualizar_modificado_en()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.modificado_en := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_calificacion_modificado_en ON public.calificaciones;
CREATE TRIGGER trg_calificacion_modificado_en
  BEFORE UPDATE ON public.calificaciones
  FOR EACH ROW
  EXECUTE FUNCTION public.actualizar_modificado_en();

-- Valida en capa de BD que la suma de Factores 8 al 16 sea <= 1.00000000
CREATE OR REPLACE FUNCTION public.validar_tope_factores_8_16()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_suma numeric(18,8);
BEGIN
  SELECT COALESCE(SUM(factor), 0)
  INTO v_suma
  FROM public.calificacion_columnas
  WHERE calificacion_id = NEW.calificacion_id
    AND columna_numero BETWEEN 8 AND 16;

  IF ROUND(v_suma, 8) > 1.00000000 THEN
    RAISE EXCEPTION 'Regla tributaria violada: suma de factores 8 al 16 (%) supera 1.00000000', v_suma;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_tope_factores ON public.calificacion_columnas;
CREATE CONSTRAINT TRIGGER trg_validar_tope_factores
  AFTER INSERT OR UPDATE ON public.calificacion_columnas
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.validar_tope_factores_8_16();

-- =============================================================================
-- FUNCIONES AUXILIARES RBAC (SECURITY DEFINER con search_path fijo)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.auth_rol()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rol FROM public.perfiles_usuario WHERE id = auth.uid() AND activo = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.auth_corredora_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT corredora_id FROM public.perfiles_usuario WHERE id = auth.uid() AND activo = true LIMIT 1;
$$;

-- =============================================================================
-- POLÍTICAS RLS (ROW LEVEL SECURITY) EN TODAS LAS TABLAS
-- =============================================================================

ALTER TABLE public.corredoras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mercados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.columnas_dj ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lotes_carga ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calificacion_columnas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_auditoria ENABLE ROW LEVEL SECURITY;

-- CORREDORAS
DROP POLICY IF EXISTS "corredoras_select" ON public.corredoras;
CREATE POLICY "corredoras_select" ON public.corredoras
  FOR SELECT TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA' OR id = public.auth_corredora_id());

DROP POLICY IF EXISTS "corredoras_admin_write" ON public.corredoras;
CREATE POLICY "corredoras_admin_write" ON public.corredoras
  FOR ALL TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA')
  WITH CHECK (public.auth_rol() = 'ADMIN_BOLSA');

-- PERFILES DE USUARIO
DROP POLICY IF EXISTS "perfiles_select" ON public.perfiles_usuario;
CREATE POLICY "perfiles_select" ON public.perfiles_usuario
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.auth_rol() = 'ADMIN_BOLSA');

DROP POLICY IF EXISTS "perfiles_admin_write" ON public.perfiles_usuario;
CREATE POLICY "perfiles_admin_write" ON public.perfiles_usuario
  FOR ALL TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA')
  WITH CHECK (public.auth_rol() = 'ADMIN_BOLSA');

-- CATÁLOGOS (mercados, columnas_dj)
DROP POLICY IF EXISTS "mercados_select" ON public.mercados;
CREATE POLICY "mercados_select" ON public.mercados
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "mercados_admin_write" ON public.mercados;
CREATE POLICY "mercados_admin_write" ON public.mercados
  FOR ALL TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA')
  WITH CHECK (public.auth_rol() = 'ADMIN_BOLSA');

DROP POLICY IF EXISTS "columnas_dj_select" ON public.columnas_dj;
CREATE POLICY "columnas_dj_select" ON public.columnas_dj
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "columnas_dj_admin_write" ON public.columnas_dj;
CREATE POLICY "columnas_dj_admin_write" ON public.columnas_dj
  FOR ALL TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA')
  WITH CHECK (public.auth_rol() = 'ADMIN_BOLSA');

-- LOTES DE CARGA
DROP POLICY IF EXISTS "lotes_select" ON public.lotes_carga;
CREATE POLICY "lotes_select" ON public.lotes_carga
  FOR SELECT TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id());

DROP POLICY IF EXISTS "lotes_insert" ON public.lotes_carga;
CREATE POLICY "lotes_insert" ON public.lotes_carga
  FOR INSERT TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id())
  );

DROP POLICY IF EXISTS "lotes_update" ON public.lotes_carga;
CREATE POLICY "lotes_update" ON public.lotes_carga
  FOR UPDATE TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id())
  WITH CHECK (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id());

-- CALIFICACIONES
DROP POLICY IF EXISTS "calificaciones_select" ON public.calificaciones;
CREATE POLICY "calificaciones_select" ON public.calificaciones
  FOR SELECT TO authenticated
  USING (
    public.auth_rol() = 'ADMIN_BOLSA'
    OR corredora_id = public.auth_corredora_id()
    OR (origen = 'SISTEMA' AND corredora_id IS NULL)
  );

DROP POLICY IF EXISTS "calificaciones_insert" ON public.calificaciones;
CREATE POLICY "calificaciones_insert" ON public.calificaciones
  FOR INSERT TO authenticated
  WITH CHECK (
    public.auth_rol() = 'ADMIN_BOLSA'
    OR (
      public.auth_rol() = 'CORREDOR_BOLSA'
      AND corredora_id = public.auth_corredora_id()
      AND origen IN ('MANUAL', 'ARCHIVO')
    )
  );

DROP POLICY IF EXISTS "calificaciones_update" ON public.calificaciones;
CREATE POLICY "calificaciones_update" ON public.calificaciones
  FOR UPDATE TO authenticated
  USING (
    public.auth_rol() = 'ADMIN_BOLSA'
    OR (public.auth_rol() = 'CORREDOR_BOLSA' AND corredora_id = public.auth_corredora_id())
  )
  WITH CHECK (
    public.auth_rol() = 'ADMIN_BOLSA'
    OR (public.auth_rol() = 'CORREDOR_BOLSA' AND corredora_id = public.auth_corredora_id())
  );

-- CALIFICACION COLUMNAS
DROP POLICY IF EXISTS "cal_col_select" ON public.calificacion_columnas;
CREATE POLICY "cal_col_select" ON public.calificacion_columnas
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.calificaciones c
      WHERE c.id = calificacion_id
        AND (
          public.auth_rol() = 'ADMIN_BOLSA'
          OR c.corredora_id = public.auth_corredora_id()
          OR (c.origen = 'SISTEMA' AND c.corredora_id IS NULL)
        )
    )
  );

DROP POLICY IF EXISTS "cal_col_write" ON public.calificacion_columnas;
CREATE POLICY "cal_col_write" ON public.calificacion_columnas
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.calificaciones c
      WHERE c.id = calificacion_id
        AND (
          public.auth_rol() = 'ADMIN_BOLSA'
          OR (public.auth_rol() = 'CORREDOR_BOLSA' AND c.corredora_id = public.auth_corredora_id())
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.calificaciones c
      WHERE c.id = calificacion_id
        AND (
          public.auth_rol() = 'ADMIN_BOLSA'
          OR (public.auth_rol() = 'CORREDOR_BOLSA' AND c.corredora_id = public.auth_corredora_id())
        )
    )
  );

-- LOG DE AUDITORÍA (Append-only: sin UPDATE ni DELETE para garantizar no repudio)
DROP POLICY IF EXISTS "auditoria_select" ON public.log_auditoria;
CREATE POLICY "auditoria_select" ON public.log_auditoria
  FOR SELECT TO authenticated
  USING (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id());

DROP POLICY IF EXISTS "auditoria_insert" ON public.log_auditoria;
CREATE POLICY "auditoria_insert" ON public.log_auditoria
  FOR INSERT TO authenticated
  WITH CHECK (
    usuario_id = auth.uid()
    AND (public.auth_rol() = 'ADMIN_BOLSA' OR corredora_id = public.auth_corredora_id())
  );

-- =============================================================================
-- PERMISOS DE ESQUEMA Y TABLAS PARA SUPABASE (evaluados junto con RLS)
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON
  public.corredoras,
  public.perfiles_usuario,
  public.mercados,
  public.columnas_dj,
  public.lotes_carga,
  public.calificaciones,
  public.calificacion_columnas
TO authenticated;
GRANT DELETE ON public.calificacion_columnas TO authenticated;
GRANT SELECT, INSERT ON public.log_auditoria TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

