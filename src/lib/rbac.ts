export type RolUsuario = "CORREDOR_BOLSA" | "ADMIN_BOLSA";

export interface PerfilUsuario {
  id: string;
  email: string;
  nombre_completo: string;
  rol: RolUsuario;
  corredora_id: string | null;
  corredora_nombre?: string | null;
}

export function esAdministradorBolsa(perfil: PerfilUsuario | null): boolean {
  return perfil?.rol === "ADMIN_BOLSA";
}

export function puedeModificarCalificacion(
  perfil: PerfilUsuario | null,
  calificacionCorredoraId: string | null
): boolean {
  if (!perfil) return false;
  if (perfil.rol === "ADMIN_BOLSA") return true;
  return (
    perfil.rol === "CORREDOR_BOLSA" &&
    perfil.corredora_id !== null &&
    calificacionCorredoraId === perfil.corredora_id
  );
}

export function puedeVerAuditoriaDeCorredora(
  perfil: PerfilUsuario | null,
  registroCorredoraId: string | null
): boolean {
  if (!perfil) return false;
  if (perfil.rol === "ADMIN_BOLSA") return true;
  return (
    perfil.corredora_id !== null && registroCorredoraId === perfil.corredora_id
  );
}
