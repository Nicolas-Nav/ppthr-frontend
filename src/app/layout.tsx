import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  // "latin-ext" es obligatorio para que existan los glifos de ñ/Ñ y otros
  // caracteres propios del español — con solo "latin" el navegador no
  // encuentra el glifo y muestra el símbolo de reemplazo (�).
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Diagnóstico de Madurez de RR.HH. · PPT HR Solutions",
  description:
    "Evalúa la madurez de la gestión de personas de tu empresa en ocho dimensiones y recibe un plan de acción priorizado.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${bricolage.variable} ${hanken.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
