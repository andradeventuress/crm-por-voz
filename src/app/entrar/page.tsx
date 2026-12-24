import { Suspense } from "react";
import { marca } from "@/marca";
import { FormularioEntrar } from "./formulario-entrar";

export const metadata = { title: "Entrar" };

async function ConteudoEntrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return <FormularioEntrar erroLink={erro === "link"} />;
}

export default function PaginaEntrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-marca font-semibold text-white" aria-hidden>
        {marca.sigla}
      </span>
      <h1 className="text-3xl font-semibold tracking-tight">{marca.nome}</h1>
      <p className="mb-8 mt-2 text-stone-600">Grave o atendimento, a gente organiza o resto.</p>
      <Suspense fallback={null}>
        <ConteudoEntrar searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
