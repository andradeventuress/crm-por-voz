"use client";

import { useState, useTransition } from "react";
import { desmarcarEnvio } from "../acoes-mensagens";

export function DesfazerEnvio({ id }: { id: string }) {
  const [desfazendo, iniciar] = useTransition();
  const [erro, setErro] = useState(false);
  return (
    <button
      type="button"
      disabled={desfazendo}
      onClick={() => iniciar(async () => setErro(Boolean((await desmarcarEnvio(id)).erro)))}
      className="min-h-11 shrink-0 px-2 text-sm font-medium text-stone-600 underline underline-offset-4 disabled:opacity-60"
    >
      {erro ? "Tentar de novo" : "Não enviei"}
    </button>
  );
}
