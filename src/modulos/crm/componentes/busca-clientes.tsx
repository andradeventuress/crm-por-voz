"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

/** Campo de busca que filtra a lista enquanto digita (atualiza ?q= na URL). */
export function BuscaClientes({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [buscando, iniciar] = useTransition();
  const router = useRouter();
  const caminho = usePathname();

  useEffect(() => {
    if (texto === inicial) return;
    const t = setTimeout(() => {
      const q = texto.trim();
      iniciar(() => router.replace(q ? `${caminho}?q=${encodeURIComponent(q)}` : caminho, { scroll: false }));
    }, 250);
    return () => clearTimeout(t);
  }, [texto, inicial, caminho, router]);

  return (
    <form role="search" action={caminho} className="relative" onSubmit={(e) => e.preventDefault()}>
      <input
        type="search"
        name="q"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar por nome"
        aria-label="Buscar cliente por nome"
        className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-marca focus:ring-2 focus:ring-marca/20"
      />
      {buscando && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-stone-400">buscando…</span>
      )}
    </form>
  );
}
