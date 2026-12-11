import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import type { CSSProperties } from "react";
import { marca } from "@/marca";
import { RegistrarServiceWorker } from "@/modulos/pwa/registrar-sw";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: marca.nome, template: `%s · ${marca.nome}` },
  description: marca.descricao,
  applicationName: marca.nome,
  appleWebApp: {
    capable: true,
    title: marca.nomeCurto,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: marca.corPrincipal,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geist.variable} h-full antialiased`}
      style={{ "--cor-marca": marca.corPrincipal, "--cor-fundo": marca.corFundo } as CSSProperties}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
