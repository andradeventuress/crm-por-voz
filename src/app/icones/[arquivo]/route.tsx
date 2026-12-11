// Ícones do manifesto: /icones/192.png, /icones/512.png, /icones/maskable-512.png
import { gerarIcone } from "@/lib/icone-marca";

const ICONES: Record<string, { tamanho: number; mascaravel: boolean }> = {
  "192.png": { tamanho: 192, mascaravel: false },
  "512.png": { tamanho: 512, mascaravel: false },
  "maskable-512.png": { tamanho: 512, mascaravel: true },
};

export function generateStaticParams() {
  return Object.keys(ICONES).map((arquivo) => ({ arquivo }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  const { arquivo } = await params;
  const icone = ICONES[arquivo];
  if (!icone) return new Response("não encontrado", { status: 404 });
  return gerarIcone(icone.tamanho, icone.mascaravel);
}
