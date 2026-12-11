import { gerarIcone } from "@/lib/icone-marca";

// iPhone/iPad: ícone da tela inicial. O iOS arredonda os cantos sozinho,
// então usamos a versão sem cantos arredondados (com margem).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function IconeApple() {
  return gerarIcone(180, true);
}
