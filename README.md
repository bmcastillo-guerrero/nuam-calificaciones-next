# nuam Exchange · Mantenedor de Calificaciones Tributarias (TIHV43 · Sección V-IEC-N4-P2-C1)

Aplicación web desarrollada en **Next.js 15 (React 19 + TypeScript + Tailwind CSS)** conectada a **Supabase (PostgreSQL + Auth + Row Level Security)** y desplegable en **Vercel**, para gestionar calificaciones tributarias de dividendos (**DJ 1948 y DJ 1922**, columnas **8 a 37**) en **nuam Exchange**.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnología | Función |
| :--- | :--- | :--- |
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS | Interfaz responsive modular por perfiles, cálculo en vivo y previsualización CSV. |
| **Backend BaaS / BD** | Supabase (PostgreSQL 15 + Auth + RLS) | Persistencia relacional, autenticación JWT y aislamiento estricto por corredora mediante RLS. |
| **Validación y Seguridad** | Zod, `BigInt` 8 decimales, Headers HTTP OWASP | Regla `Σ Factores 8..16 ≤ 1`, sanitización CSV Injection, RBAC (`CORREDOR_BOLSA` / `ADMIN_BOLSA`). |
| **Pruebas** | Vitest | Pruebas unitarias automatizadas del motor tributario, carga CSV, seguridad y RBAC. |
| **Despliegue** | Vercel (SaaS/PaaS) + GitHub | CI/CD automático conectado a Supabase en la nube. |

---

## Reglas de Negocio y Seguridad Implementadas

1. **Gestión Manual (DJ 1948 / DJ 1922):**
   - Registro y edición por **Montos** (conversión automática de montos a factores al **8.° decimal** con método de mayor resto) o por **Factores Directos**.
   - Validación en cliente, servidor y *trigger* de base de datos PostgreSQL (`trg_validar_tope_factores`): **suma de Factores 8 al 16 ≤ 1.00000000**.
2. **Carga Masiva CSV con Previsualización:**
   - Parseo y vista previa fila por fila previa a la persistencia en `lotes_carga` y `calificaciones`.
   - Protección contra *CSV Formula Injection* (`=`, `+`, `-`, `@`).
3. **Auditoría Inmutable por Corredora:**
   - Bitácora *append-only* en `log_auditoria` (sin políticas RLS de `UPDATE` ni `DELETE`).
4. **Ciberseguridad y Marco Normativo:**
   - **RBAC + RLS** (`CORREDOR_BOLSA` vs `ADMIN_BOLSA`), **OWASP Top 10**, **Ley N° 19.628**, **Ley N° 21.663** y **Decreto N° 7**.

---

## Instalación y Ejecución Local

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` como `.env.local` y completar con tus credenciales de **Supabase**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_publica
   ```
   *(Nunca subas `.env.local` ni `.env` a GitHub).*
3. En el **SQL Editor** de Supabase, ejecutar en orden:
   - `supabase/01_schema_rls.sql` (tablas, triggers y políticas RLS)
   - `supabase/02_seed_demo.sql` (corredoras, mercados, columnas 8–37 y datos demo)
4. Ejecutar pruebas automatizadas:
   ```bash
   npm test
   ```
5. Levantar servidor local:
   ```bash
   npm run dev
   ```
   Abrir `http://localhost:3000`.

---

## URL de Producción

- **Producción (Vercel):** https://nuam-calificaciones-next.vercel.app
- **Repositorio GitHub:** https://github.com/bmcastillo-guerrero/nuam-calificaciones-next
