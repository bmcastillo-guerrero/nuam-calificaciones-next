import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./config";

export function createClient() {
  const { url, key } = getSupabaseEnv();
  if (!url || !key) {
    throw new Error("Faltan variables NEXT_PUBLIC_SUPABASE_URL o clave pública de Supabase.");
  }
  return createBrowserClient(url, key);
}
