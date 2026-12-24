import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Voltar } from "@/modulos/crm/componentes/voltar";
import { obterCliente } from "@/modulos/crm/dados";
import { exigirProfissional } from "@/modulos/crm/sessao";
import { FormularioEditarCliente } from "./formulario-editar-cliente";

export const metadata = { title: "Editar cliente" };

type Props = { params: Promise<{ id: string }> };

export default function PaginaEditar({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-stone-200/70" />}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: Props) {
  await exigirProfissional();
  const cliente = await obterCliente((await params).id);
  if (!cliente) notFound();
  return (
    <>
      <Voltar href={`/clientes/${cliente.id}`}>{cliente.nome}</Voltar>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Editar cliente</h1>
      <FormularioEditarCliente
        id={cliente.id}
        inicial={{
          nome: cliente.nome,
          telefone: cliente.telefone ?? "",
          objetivo: cliente.objetivo ?? "",
          data: cliente.proximo_contato_em ?? "",
          hora: cliente.proximo_contato_hora?.slice(0, 5) ?? "",
        }}
      />
    </>
  );
}
