import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "nuam Exchange · Mantenedor de Calificaciones Tributarias (TIHV43)",
  description:
    "Plataforma de gestión manual, carga masiva CSV, validación tributaria DJ 1948/1922 y auditoría con Supabase RLS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
