"use client";

import { useState } from "react";
import { Icone } from "./icones";

export function BotaoCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sem permissão para copiar: o texto continua selecionável no campo.
    }
  }

  return (
    <button type="button" onClick={copiar} className="botao-secundario" aria-live="polite">
      <Icone nome={copiado ? "check" : "copiar"} />
      {copiado ? "Copiado" : "Copiar"}
    </button>
  );
}
