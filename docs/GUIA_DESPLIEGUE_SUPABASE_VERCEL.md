# Guía Paso a Paso: Supabase + GitHub + Vercel (TIHV43 · V-IEC-N4-P2-C1)

Sigue estos pasos en orden para dejar tu proyecto **100 % en producción en la nube** y sacar las capturas para tu informe. *(Recuerda nunca compartir ni subir tus contraseñas o `.env.local` a GitHub).*

---

## Paso 1: Crear Base de Datos y RLS en Supabase (5 minutos)

1. Entra a [https://supabase.com](https://supabase.com) e inicia sesión con tu cuenta de GitHub.
2. Haz clic en **New Project**:
   - **Name:** `nuam-calificaciones`
   - **Database Password:** guarda una clave segura en un bloc de notas en tu PC.
   - **Region:** South America (São Paulo) o US East.
   - Haz clic en **Create new project** y espera ~1 minuto.
3. En el menú izquierdo ve a **SQL Editor → New query**:
   - Abre el archivo `supabase/01_schema_rls.sql`, copia todo su contenido, pégalo en el editor y presiona **Run**.
   - **Captura 1 para el informe:** toma pantallazo del mensaje *"Success. No rows returned"* mostrando el script ejecutado en Supabase.
4. Crea otra consulta (**New query**), pega todo el contenido de `supabase/02_seed_demo.sql` y presiona **Run**.
5. Ve a **Database → Tables** (o **Authentication → Policies**) y verifica que las 8 tablas tienen **RLS enabled** (candado verde).
   - **Captura 2 para el informe:** pantallazo de las tablas y políticas RLS activas.

---

## Paso 2: Crear Usuarios Demo en Supabase Auth

1. En el menú izquierdo de Supabase ve a **Authentication → Users → Add user → Create new user**:
   - Crea `corredor_a@nuam-demo.cl` (con una contraseña segura, ej. `NuamDemo2026!`)
   - Crea `corredor_b@nuam-demo.cl`
   - Crea `admin@nuam-demo.cl`
2. Copia el **User UID** de cada uno y ejecuta esto en **SQL Editor** reemplazando los `<UUID_...>`:
   ```sql
   INSERT INTO public.perfiles_usuario (id, email, nombre_completo, rol, corredora_id) VALUES
     ('<UUID_CORREDOR_A>', 'corredor_a@nuam-demo.cl', 'Corredor Santiago Sur', 'CORREDOR_BOLSA', '11111111-1111-4111-8111-111111111111'),
     ('<UUID_CORREDOR_B>', 'corredor_b@nuam-demo.cl', 'Corredor Andes Capital', 'CORREDOR_BOLSA', '22222222-2222-4222-8222-222222222222'),
     ('<UUID_ADMIN>',      'admin@nuam-demo.cl',      'Administrador Bolsa nuam', 'ADMIN_BOLSA', NULL);
   ```

---

## Paso 3: Probar Localmente con `.env.local`

1. En Supabase ve a **Project Settings → API** (o **Connect**):
   - Copia **Project URL** (`https://xxxx.supabase.co`)
   - Copia **anon public key**
2. En la carpeta `C:\Users\FAMILIA LOVE\Documents\nuam-calificaciones-next`, crea el archivo `.env.local` con:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=TU_PROJECT_URL
   NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_ANON_KEY
   ```
3. Abre una terminal en la carpeta y ejecuta:
   ```bash
   npm run dev
   ```
4. Entra a `http://localhost:3000`, inicia sesión con `corredor_a@nuam-demo.cl` y comprueba que:
   - No ves la calificación de `Corredora Andes Capital`, pero sí la de `Bolsa (Sistema)` y la tuya.
   - Si luego entras como `admin@nuam-demo.cl`, ves todas las corredoras.

---

## Paso 4: Subir a GitHub y Desplegar en Vercel

1. Crea un repositorio nuevo en GitHub (ej. `nuam-calificaciones-next`).
2. En la carpeta del proyecto ejecuta:
   ```bash
   git init
   git add .
   git commit -m "feat: mantenedor nuam Exchange Next.js + Supabase RLS + pruebas"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/nuam-calificaciones-next.git
   git push -u origin main
   ```
   *(Verifica que `.env.local` NO se subió a GitHub, gracias a `.gitignore`).*
3. Entra a [https://vercel.com](https://vercel.com) → **Add New → Project** → importa tu repo `nuam-calificaciones-next`:
   - En **Environment Variables** agrega:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Haz clic en **Deploy**.
4. Cuando termine (~1 min), abre tu URL pública `https://...vercel.app` y haz las capturas finales para el informe y la defensa.
