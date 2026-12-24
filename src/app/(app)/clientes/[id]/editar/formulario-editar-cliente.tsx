"use client";

import { useActionState } from "react";
import { salvarCliente, type EstadoEdicao, type ValoresCliente } from "./acoes";

export function FormularioEditarCliente({ id, inicial }: { id: string; inicial: ValoresCliente }) {
  const [estado, acao, salvando] = useActionState<EstadoEdicao, FormData>(salvarCliente.bind(null, id), {});
  const v = estado.valores ?? inicial;

  return (
    <form action={acao} className="cartao flex flex-col gap-5 p-5">
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">Nome</span>
        <input
          name="nome"
          required
          minLength={2}
          maxLength={120}
          defaultValue={v.nome}
          autoComplete="off"
          className="campo"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">WhatsApp com DDD</span>
        <input
          name="telefone"
          type="tel"
          maxLength={30}
          defaultValue={v.telefone}
          placeholder="(11) 90000-0000"
          autoComplete="off"
          className="campo"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">Objetivo</span>
        <textarea name="objetivo" rows={2} maxLength={500} defaultValue={v.objetivo} className="campo" />
      </label>
      <fieldset>
        <legend className="rotulo mb-1.5">Próxima consulta</legend>
        <div className="grid grid-cols-2 gap-3">
          <input
            name="data"
            type="date"
            defaultValue={v.data}
            aria-label="Data da próxima consulta"
            className="campo min-w-0"
          />
          <input
            name="hora"
            type="time"
            defaultValue={v.hora}
            aria-label="Horário da próxima consulta"
            className="campo min-w-0"
          />
        </div>
        <p className="mt-1.5 text-sm text-stone-600">Os lembretes são montados a partir desta data.</p>
      </fieldset>
      {estado.erro && (
        <p role="alert" className="text-red-700">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={salvando} className="botao-primario self-start">
        {salvando ? "Salvando…" : "Salvar cliente"}
      </button>
    </form>
  );
}
