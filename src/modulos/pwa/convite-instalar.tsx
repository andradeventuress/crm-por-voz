"use client";

import { useEffect, useState } from "react";

type EventoInstalar = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const CHAVE_DISPENSADO = "convite-instalar-dispensado-em";
const DIAS_SILENCIO = 14;

function jaInstalado() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function ehIOS() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function dispensadoRecentemente() {
  const em = Number(localStorage.getItem(CHAVE_DISPENSADO) ?? 0);
  return Date.now() - em < DIAS_SILENCIO * 86_400_000;
}

/** Faixa que convida a instalar o app na tela inicial. Some se já estiver instalado. */
export function ConviteInstalar({ nomeApp }: { nomeApp: string }) {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [modo, setModo] = useState<"oculto" | "botao" | "ios">("oculto");
  const [mostrarPassos, setMostrarPassos] = useState(false);

  useEffect(() => {
    if (jaInstalado() || dispensadoRecentemente()) return;

    const aoPoderInstalar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
      setModo("botao");
    };
    const aoInstalar = () => setModo("oculto");

    window.addEventListener("beforeinstallprompt", aoPoderInstalar);
    window.addEventListener("appinstalled", aoInstalar);
    // iOS não dispara beforeinstallprompt: mostramos as instruções.
    const t = ehIOS() ? setTimeout(() => setModo("ios"), 0) : undefined;

    return () => {
      window.removeEventListener("beforeinstallprompt", aoPoderInstalar);
      window.removeEventListener("appinstalled", aoInstalar);
      if (t) clearTimeout(t);
    };
  }, []);

  if (modo === "oculto") return null;

  function dispensar() {
    localStorage.setItem(CHAVE_DISPENSADO, String(Date.now()));
    setModo("oculto");
  }

  async function instalar() {
    if (!evento) return;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    setEvento(null);
    if (outcome === "accepted") setModo("oculto");
  }

  return (
    <div className="mb-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200" role="region" aria-label="Instalar o app">
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- ícone pequeno e local */}
        <img src="/icones/192.png" alt="" width={44} height={44} className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Instale o {nomeApp}</p>
          <p className="text-sm text-stone-600">Abra direto da tela inicial, em tela cheia, como um app.</p>
        </div>
        <button type="button" onClick={dispensar} aria-label="Agora não" className="-mr-1 -mt-1 p-1 text-xl leading-none text-stone-400">
          ×
        </button>
      </div>

      {modo === "botao" && (
        <button type="button" onClick={instalar} className="mt-3 w-full rounded-xl bg-marca px-4 py-3 font-semibold text-white active:brightness-95">
          Instalar app
        </button>
      )}

      {modo === "ios" &&
        (mostrarPassos ? (
          <ol className="mt-3 list-decimal space-y-1.5 rounded-xl bg-stone-50 p-3 pl-8 text-sm text-stone-700">
            <li>
              Abra esta página no <strong>Safari</strong>.
            </li>
            <li>
              Toque em <strong>Compartilhar</strong> <span aria-hidden>(quadrado com seta ↑)</span>.
            </li>
            <li>
              Escolha <strong>Adicionar à Tela de Início</strong> e toque em <strong>Adicionar</strong>.
            </li>
          </ol>
        ) : (
          <button
            type="button"
            onClick={() => setMostrarPassos(true)}
            className="mt-3 w-full rounded-xl px-4 py-3 font-semibold text-marca ring-1 ring-stone-300"
          >
            Como instalar no iPhone
          </button>
        ))}
    </div>
  );
}
