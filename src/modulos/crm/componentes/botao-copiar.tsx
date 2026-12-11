"use client";

import { useState } from "react";

export function BotaoCopiar({ texto, rotulo = "Copiar mensagem" }: { texto: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Navegadores antigos: seleção manual via textarea temporário.
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="w-full rounded-xl bg-marca px-4 py-3 font-semibold text-white active:brightness-95"
    >
      {copiado ? "Copiado ✓" : rotulo}
    </button>
  );
}
