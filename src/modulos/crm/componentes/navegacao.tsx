"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { marca } from "@/marca";
import { Icone, type NomeIcone } from "./icones";

const ITENS: { href: string; rotulo: string; icone: NomeIcone }[] = [
  { href: "/hoje", rotulo: "Hoje", icone: "hoje" },
  { href: "/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/ajustes", rotulo: "Ajustes", icone: "ajustes" },
];

export function Navegacao() {
  return <Barras caminho={usePathname()} />;
}

/** Menu lateral no computador, barra inferior no celular. */
export function Barras({ caminho }: { caminho: string }) {
  // Gravando ou revisando: tela sem distrações, só o botão de voltar.
  const foco = caminho.endsWith("/gravar");
  const ativo = (href: string) => caminho === href || caminho.startsWith(`${href}/`);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-stone-200 bg-white px-3 py-6 lg:flex">
        <Link href="/hoje" className="mb-8 flex items-center gap-3 px-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-marca text-sm font-semibold text-white">
            {marca.sigla}
          </span>
          <span className="font-semibold tracking-tight">{marca.nome}</span>
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {ITENS.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo(i.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium ${
                ativo(i.href) ? "bg-marca/10 text-marca" : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <Icone nome={i.icone} />
              {i.rotulo}
            </Link>
          ))}
        </nav>
      </aside>

      {!foco && (
        <nav
          aria-label="Principal"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {ITENS.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo(i.href) ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                ativo(i.href) ? "text-marca" : "text-stone-500"
              }`}
            >
              <Icone nome={i.icone} className="h-6 w-6" />
              {i.rotulo}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
