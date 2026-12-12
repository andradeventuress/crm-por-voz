import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { obterCliente } from "@/modulos/crm/dados";
import { formatarData } from "@/modulos/crm/dominio";
import { exigirProfissional } from "@/modulos/crm/sessao";
import { Gravador } from "./gravador";

export const metadata: Metadata = { title: "Gravar atendimento" };

type Props = { params: Promise<{ id: string }> };

export default function PaginaGravar({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" />}>
      <ConteudoGravar params={params} />
    </Suspense>
  );
}

async function ConteudoGravar({ params }: Props) {
  const { config } = await exigirProfissional();
  const { id } = await params;
  const cliente = await obterCliente(id);
  if (!cliente) notFound();

  return (
    <>
      <Link href={`/clientes/${cliente.id}`} className="mb-3 inline-block py-1 text-sm text-stone-600">
        ← {cliente.nome}
      </Link>
      <Gravador
        cliente={{
          id: cliente.id,
          nome: cliente.nome,
          objetivo: cliente.objetivo,
          dados: cliente.dados ?? {},
          pontos_de_atencao: cliente.pontos_de_atencao,
          proximo_contato_em: cliente.proximo_contato_em,
          temPacoteDeConsultas: cliente.pacote_consultas_total !== null,
          consentimento: cliente.consentimento_em ? formatarData(cliente.consentimento_em) : null,
        }}
        campos={config.camposPerfil}
      />
    </>
  );
}
