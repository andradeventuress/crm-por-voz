import { Suspense } from "react";
import { exigirProfissional } from "@/modulos/crm/sessao";
import { FormularioAjustes } from "./formulario-ajustes";

export const metadata = { title: "Ajustes" };

export default function PaginaAjustes() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Ajustes</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-stone-200/70" />}>
        <Conteudo />
      </Suspense>
      <form action="/sair" method="post" className="mt-6">
        <button type="submit" className="botao-secundario">
          Sair da conta
        </button>
      </form>
    </>
  );
}

async function Conteudo() {
  const { nome, tomDeVoz } = await exigirProfissional();
  return <FormularioAjustes nome={nome} tom={tomDeVoz} />;
}
