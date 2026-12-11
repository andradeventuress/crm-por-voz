"use client";

import { useActionState } from "react";
import { salvarNovoCliente, type EstadoNovoCliente } from "../acoes";

const CAMPO =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/20";

export function FormularioNovoCliente() {
  const [estado, acao, salvando] = useActionState<EstadoNovoCliente, FormData>(salvarNovoCliente, {});
  const v = estado.valores;

  return (
    <form action={acao} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Nome *</span>
        <input name="nome" required minLength={2} maxLength={120} defaultValue={v?.nome} autoComplete="off" className={CAMPO} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">WhatsApp</span>
        <input name="telefone" type="tel" inputMode="tel" maxLength={30} defaultValue={v?.telefone} placeholder="(11) 90000-0000" className={CAMPO} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-medium">Objetivo</span>
        <textarea name="objetivo" rows={3} maxLength={500} defaultValue={v?.objetivo} placeholder="Ex.: perder 5 kg até o verão" className={CAMPO} />
      </label>

      <label className="flex items-start gap-3 rounded-xl bg-stone-100 p-4">
        <input name="consentimento" type="checkbox" value="sim" required className="mt-1 h-5 w-5 shrink-0 accent-marca" />
        <span className="text-sm text-stone-700">
          Declaro que o cliente <strong>autorizou o registro</strong> dos dados dele, incluindo informações de saúde,
          para acompanhamento nutricional, conforme a LGPD.
        </span>
      </label>

      {estado.erro && <p className="text-red-700">{estado.erro}</p>}

      <button type="submit" disabled={salvando} className="rounded-xl bg-marca px-4 py-3 text-lg font-semibold text-white disabled:opacity-60">
        {salvando ? "Salvando…" : "Cadastrar cliente"}
      </button>
    </form>
  );
}
