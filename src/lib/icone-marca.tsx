// Desenha o ícone do app a partir da marca (sigla + microfone sobre a cor
// principal). Usado no favicon, no ícone do iPhone e no manifesto.
import { ImageResponse } from "next/og";
import { marca } from "@/marca";

/**
 * @param tamanho lado em pixels
 * @param mascaravel true = deixa margem de segurança (Android recorta em círculo/gota)
 */
export function gerarIcone(tamanho: number, mascaravel = false) {
  const arte = mascaravel ? 0.62 : 0.8; // fração do lado ocupada pelo desenho
  const raio = mascaravel ? 0 : Math.round(tamanho * 0.22);
  const sigla = marca.sigla.slice(0, 2).toUpperCase();
  const fonte = Math.round(tamanho * arte * (sigla.length > 1 ? 0.42 : 0.6));
  const mic = Math.round(tamanho * arte * 0.16);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: marca.corPrincipal,
          borderRadius: raio,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              color: "white",
              fontSize: fonte,
              fontWeight: 700,
              letterSpacing: -fonte * 0.04,
              lineHeight: 1,
            }}
          >
            {sigla}
          </div>
          {/* microfone estilizado */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: mic * 0.5 }}>
            <div
              style={{
                width: mic * 0.6,
                height: mic,
                borderRadius: mic,
                background: "rgba(255,255,255,0.9)",
              }}
            />
            <div style={{ width: Math.max(2, mic * 0.12), height: mic * 0.35, background: "rgba(255,255,255,0.9)" }} />
          </div>
        </div>
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
