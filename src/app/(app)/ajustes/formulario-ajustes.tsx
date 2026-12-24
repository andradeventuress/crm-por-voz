"use client";

import { useActionState, useState } from "react";
import { salvarAjustes, type EstadoAjustes } from "./acoes";

export function FormularioAjustes(inicial: { nome: string; tom: string }) {
  const [estado, acao, salvando] = useActionState<EstadoAjustes, FormData>(salvarAjustes, {});
  const [nome, setNome] = useState(inicial.nome);
  const [tom, setTom] = useState(inicial.tom);

  return (
    <form action={acao} className="cartao flex flex-col gap-5 p-5">
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">Seu nome</span>
        <input
          name="nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={120}
          autoComplete="name"
          className="campo"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">Como você fala com seus clientes</span>
        <textarea
          name="tom"
          value={tom}
          onChange={(e) => setTom(e.target.value)}
          rows={4}
          maxLength={500}
          placeholder="Ex.: próxima e leve, chamo pelo primeiro nome, uso poucos emojis"
          className="campo"
        />
        <span className="text-sm text-stone-600">A IA segue esse jeito ao personalizar as mensagens.</span>
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={salvando} className="botao-primario">
          {salvando ? "Salvando…" : "Salvar ajustes"}
        </button>
        <p role="status" className="text-sm">
          {estado.ok && !salvando && <span className="text-emerald-800">Ajustes salvos</span>}
          {estado.erro && <span className="text-red-700">{estado.erro}</span>}
        </p>
      </div>
    </form>
  );
}
