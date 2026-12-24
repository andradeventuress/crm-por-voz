"use client";

import { useState } from "react";
import { ROTULO_TIPO, TIPOS_PERSONALIZAVEIS, type TipoMensagem } from "../mensagens";
import { EditorMensagem } from "./editor-mensagem";

/** Mensagem avulsa, no perfil do cliente: escolhe o motivo e envia. */
export function NovaMensagem({
  inicial,
  textos,
  hoje,
  ...cliente
}: {
  clienteId: string;
  nome: string;
  telefone: string | null;
  hoje: string;
  inicial: TipoMensagem;
  textos: Record<TipoMensagem, string>;
}) {
  const [tipo, setTipo] = useState<TipoMensagem>(inicial);
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Motivo da mensagem">
        {TIPOS_PERSONALIZAVEIS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === tipo}
            onClick={() => setTipo(t)}
            className={`min-h-9 rounded-full border px-3.5 text-sm font-medium ${
              t === tipo ? "border-marca bg-marca/10 text-marca" : "border-stone-300 text-stone-600 hover:bg-stone-50"
            }`}
          >
            {ROTULO_TIPO[t]}
          </button>
        ))}
      </div>
      <EditorMensagem key={tipo} {...cliente} tipo={tipo} referencia={hoje} textoInicial={textos[tipo]} />
    </>
  );
}
