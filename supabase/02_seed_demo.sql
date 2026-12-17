-- =============================================================================
-- nuam Exchange · Datos Iniciales (DML) para Supabase
-- Ejecutar DESPUÉS de 01_schema_rls.sql
-- =============================================================================

-- 1. CORREDORAS
INSERT INTO public.corredoras (id, codigo, rut, nombre) VALUES
  ('11111111-1111-4111-8111-111111111111', 'CORR-A', '76.111.222-3', 'Corredora Santiago Sur S.A.'),
  ('22222222-2222-4222-8222-222222222222', 'CORR-B', '76.333.444-5', 'Corredora Andes Capital Ltda.')
ON CONFLICT (codigo) DO NOTHING;

-- 2. MERCADOS
INSERT INTO public.mercados (codigo, nombre) VALUES
  ('AC', 'Acciones'),
  ('CF', 'Cuotas de Fondos Mutuos'),
  ('FI', 'Fondos de Inversión'),
  ('RF', 'Renta Fija')
ON CONFLICT (codigo) DO NOTHING;

-- 3. COLUMNAS DJ 1948 / DJ 1922 (8 a 37)
INSERT INTO public.columnas_dj (numero, descripcion, en_base_calculo, en_tope_suma) VALUES
  (8,  'Con crédito por IDPC generados a contar del 01.01.2017', true, true),
  (9,  'Con crédito por IDPC acumulados hasta el 31.12.2016', true, true),
  (10, 'Con derecho a crédito por pago de IDPC voluntario', true, true),
  (11, 'Sin derecho a crédito', true, true),
  (12, 'Rentas provenientes del registro RAP y Diferencia Inicial ex Art. 14 TER A)', true, true),
  (13, 'Otras rentas percibidas Sin Prioridad en su orden de imputación', true, true),
  (14, 'Exceso Distribuciones Desproporcionadas (N°9 Art.14 A)', true, true),
  (15, 'Utilidades afectadas con impuesto sustitutivo al FUT (ISFUT) Ley N°20.780', true, true),
  (16, 'Rentas generadas hasta el 31.12.1983 (regla tope suma 8 al 16)', true, true),
  (17, 'Rentas Exentas de IGC (Art. 11, Ley 18.401), Afectas a Impuesto Adicional', true, false),
  (18, 'Rentas Exentas de Impuesto Global Complementario (IGC)', true, false),
  (19, 'Ingresos No Constitutivos de Renta (INR)', true, false),
  (20, 'No Sujetos a Restitución generados Hasta el 31.12.2019 Sin derecho', false, false),
  (21, 'No Sujetos a Restitución generados Hasta el 31.12.2019 Con derecho', false, false),
  (22, 'No Sujetos a Restitución generados a contar del 01.01.2020 Sin derecho', false, false),
  (23, 'No Sujetos a Restitución generados a contar del 01.01.2020 Con derecho', false, false),
  (24, 'Sujeto a restitución sin derecho (hasta 31.12.2019)', false, false),
  (25, 'Sujeto a restitución con derecho (hasta 31.12.2019)', false, false),
  (26, 'Sujeto a restitución sin derecho (desde 01.01.2020)', false, false),
  (27, 'Sujeto a restitución con derecho (desde 01.01.2020)', false, false),
  (28, 'Crédito por Impuesto Tasa Adicional ex Art. 21 LIR / IPE', false, false),
  (29, 'Asociados a Rentas Afectas, sin derecho a devolución', false, false),
  (30, 'Asociados a Rentas Afectas, con derecho a devolución', false, false),
  (31, 'Asociados a Rentas Exentas (Art. 11, Ley 18.401), sin derecho', false, false),
  (32, 'Asociados a Rentas Exentas (Art. 11, Ley 18.401), con derecho', false, false),
  (33, 'Crédito contra impuestos finales por IPE', false, false),
  (34, 'Devolución de capital Art. 17 N°7 LIR', false, false),
  (35, 'Crédito por impuesto pagado en el exterior (Art. 41 A)', false, false),
  (36, 'Otros créditos tributarios especiales DJ 1948 / 1922', false, false),
  (37, 'Impuesto único o retención complementaria aplicable', false, false)
ON CONFLICT (numero) DO NOTHING;

-- 4. CALIFICACIÓN OFICIAL DE SISTEMA (Bolsa de Comercio de Santiago - caso prueba HDU)
INSERT INTO public.calificaciones (
  id, corredora_id, origen, tipo_dj, ejercicio, mercado_codigo, instrumento,
  fecha_pago, descripcion, secuencia_evento, dividendo, valor_historico,
  factor_actualizacion, isfut, inscrito, monto_total_certificado, metodo, estado
) VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  NULL, 'SISTEMA', 'DJ1948', 2025, 'AC', 'CHILE',
  '2025-04-28', 'Dividendo Ordinario N° 112 Banco de Chile (Referencia Bolsa)',
  10004501, 368745318.0000, 368745318.0000, 1.00000000, false, true,
  368745318.0000, 'MONTOS', 'ACTIVA'
) ON CONFLICT DO NOTHING;

INSERT INTO public.calificacion_columnas (calificacion_id, columna_numero, monto, factor) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 8,  192770580.0000, 0.52277431),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 9,   64161878.0000, 0.17400052),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 11, 111812860.0000, 0.30322517)
ON CONFLICT DO NOTHING;

-- 5. CALIFICACIONES LOCALES DE EJEMPLO POR CORREDORA
INSERT INTO public.calificaciones (
  id, corredora_id, origen, tipo_dj, ejercicio, mercado_codigo, instrumento,
  fecha_pago, descripcion, secuencia_evento, dividendo, valor_historico,
  factor_actualizacion, isfut, inscrito, monto_total_certificado, metodo, estado
) VALUES
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    '11111111-1111-4111-8111-111111111111', 'MANUAL', 'DJ1948', 2025, 'AC', 'FALABELLA',
    '2025-05-15', 'Dividendo Provisorio Falabella S.A.',
    10008812, 125000000.0000, 125000000.0000, 1.00000000, false, true,
    125000000.0000, 'MONTOS', 'ACTIVA'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    '22222222-2222-4222-8222-222222222222', 'MANUAL', 'DJ1922', 2025, 'FI', 'CFI-BICE-RENTA',
    '2025-06-10', 'Distribución Fondo Inversión Renta Comercial',
    10009940, 80000000.0000, 80000000.0000, 1.00000000, true, true,
    80000000.0000, 'FACTORES', 'ACTIVA'
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.calificacion_columnas (calificacion_id, columna_numero, monto, factor) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 8,  100000000.0000, 0.80000000),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 11,  25000000.0000, 0.20000000),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 8,  NULL, 0.65000000),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 15, NULL, 0.25000000),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 22, NULL, 0.10000000)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- NOTA PARA CREAR USUARIOS EN SUPABASE AUTH:
-- Luego de crear en Authentication -> Users los correos demo, enlaza sus UUID así:
--
-- INSERT INTO public.perfiles_usuario (id, email, nombre_completo, rol, corredora_id) VALUES
--   ('<UUID_CORREDOR_A>', 'corredor_a@nuam-demo.cl', 'Bryan Castillo (Corredor A)', 'CORREDOR_BOLSA', '11111111-1111-4111-8111-111111111111'),
--   ('<UUID_CORREDOR_B>', 'corredor_b@nuam-demo.cl', 'Operador Corredora B', 'CORREDOR_BOLSA', '22222222-2222-4222-8222-222222222222'),
--   ('<UUID_ADMIN>',      'admin@nuam-demo.cl',      'Administrador Bolsa nuam', 'ADMIN_BOLSA', NULL);
-- =============================================================================
