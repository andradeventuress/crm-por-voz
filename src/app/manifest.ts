import type { MetadataRoute } from "next";
import { marca } from "@/marca";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: marca.nome,
    short_name: marca.nomeCurto,
    description: marca.descricao,
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/hoje?origem=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: marca.corFundo,
    theme_color: marca.corPrincipal,
    categories: ["business", "productivity", "health"],
    icons: [
      { src: "/icones/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mensagens de hoje", url: "/hoje", icons: [{ src: "/icones/192.png", sizes: "192x192" }] },
      { name: "Clientes", url: "/clientes", icons: [{ src: "/icones/192.png", sizes: "192x192" }] },
      { name: "Novo cliente", url: "/clientes/novo", icons: [{ src: "/icones/192.png", sizes: "192x192" }] },
    ],
  };
}
