"use client";

import { useActionState } from "react";
import { enviarLinkMagico, type EstadoEntrar } from "./acoes";

const inicial: EstadoEntrar = { status: "inicial" };

export function FormularioEntrar({ erroLink }: { erroLink: boolean }) {
  const [estado, acao, enviando] = useActionState(enviarLinkMagico, inicial);

  if (estado.status === "enviado") {
    return (
      <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-900">
        <p className="text-lg font-semibold">Confira seu e-mail</p>
        <p className="mt-1">
          Se este e-mail tiver acesso à plataforma, o link chega em instantes. Abra o e-mail{" "}
          <strong>neste mesmo aparelho</strong> e toque no link para entrar.
        </p>
      </div>
    );
  }

  return (
    <form action={acao} className="flex flex-col gap-4">
      {erroLink && (
        <p className="rounded-xl bg-amber-50 p-3 text-amber-900">
          Esse link expirou ou já foi usado. Peça um novo abaixo.
        </p>
      )}
      <label className="flex flex-col gap-2">
        <span className="font-medium">Seu e-mail</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="voce@exemplo.com"
          className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg outline-none focus:border-marca focus:ring-2 focus:ring-marca/20"
        />
      </label>
      {estado.status === "erro" && <p className="text-red-700">{estado.mensagem}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="rounded-xl bg-marca px-4 py-3 text-lg font-semibold text-white disabled:opacity-60"
      >
        {enviando ? "Enviando…" : "Receber link de acesso"}
      </button>
      <p className="text-sm text-stone-500">
        Sem senha: você entra pelo link que chega no e-mail. Acesso exclusivo para quem tem a plataforma.
      </p>
    </form>
  );
}
