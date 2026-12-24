"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { marcarComoEnviada } from "../acoes-mensagens";
import { TIPOS_PERSONALIZAVEIS, linkWhatsApp, type TipoMensagem } from "../mensagens";
import { BotaoCopiar } from "./botao-copiar";
import { Icone } from "./icones";

type Props = {
  clienteId: string;
  nome: string;
  telefone: string | null;
  tipo: TipoMensagem;
  referencia: string;
  textoInicial: string;
};

/** Texto editável + "Enviar no WhatsApp". Nada sai sem o toque da profissional. */
export function EditorMensagem({ clienteId, nome, telefone, tipo, referencia, textoInicial }: Props) {
  const [texto, setTexto] = useState(textoInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [escrevendo, setEscrevendo] = useState(false);
  const [, iniciarRegistro] = useTransition();
  const link = texto.trim() ? linkWhatsApp(telefone, texto.trim()) : null;
  const semNumero = !linkWhatsApp(telefone, "x");

  async function personalizar() {
    setErro(null);
    setEscrevendo(true);
    try {
      const resposta = await fetch("/api/mensagens/personalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clienteId, tipo }),
      });
      const r = (await resposta.json()) as { texto?: string; erro?: string };
      if (r.texto) setTexto(r.texto);
      else setErro(r.erro ?? "A IA não respondeu.");
    } catch {
      setErro("Sem conexão com a IA. Você pode enviar o texto que já está aqui.");
    } finally {
      setEscrevendo(false);
    }
  }

  function aoEnviar() {
    setErro(null);
    // O link abre o WhatsApp; aqui só anotamos o envio.
    iniciarRegistro(async () => {
      const r = await marcarComoEnviada(clienteId, tipo, referencia, texto);
      if (r.erro) setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={4}
        maxLength={2000}
        disabled={escrevendo}
        aria-label={`Mensagem para ${nome}`}
        className="campo field-sizing-content min-h-24 bg-stone-50 text-[15px] leading-relaxed disabled:opacity-60"
      />
      {erro && (
        <p role="alert" className="text-sm text-red-700">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {semNumero ? (
          <Link href={`/clientes/${clienteId}/editar`} className="botao-primario w-full sm:w-auto">
            Adicionar WhatsApp
          </Link>
        ) : (
          <a
            href={link ?? undefined}
            aria-disabled={!link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={link ? aoEnviar : undefined}
            className={`botao-primario w-full sm:w-auto ${link ? "" : "opacity-50"}`}
          >
            <Icone nome="enviar" />
            Enviar no WhatsApp
          </a>
        )}
        {TIPOS_PERSONALIZAVEIS.includes(tipo) && (
          <button
            type="button"
            onClick={personalizar}
            disabled={escrevendo}
            className="botao-secundario flex-1 whitespace-nowrap sm:flex-none"
          >
            <Icone nome="brilho" />
            {escrevendo ? "Escrevendo…" : "Escrever com IA"}
          </button>
        )}
        <BotaoCopiar texto={texto} />
      </div>
    </div>
  );
}
