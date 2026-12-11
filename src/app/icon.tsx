import { gerarIcone } from "@/lib/icone-marca";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icone() {
  return gerarIcone(64);
}
