import Link from "next/link";
import { marca } from "@/marca";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-10 border-b pt-[env(safe-area-inset-top)] border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3">
        <Link href="/clientes" className="text-lg font-bold tracking-tight text-marca">
          {marca.nome}
        </Link>
        <form action="/sair" method="post">
          <button type="submit" className="rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100">
            Sair
          </button>
        </form>
      </div>
    </header>
  );
}
