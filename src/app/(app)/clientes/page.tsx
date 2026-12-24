import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/modulos/crm/componentes/avatar";
import { Icone } from "@/modulos/crm/componentes/icones";
import { BuscaClientes } from "@/modulos/crm/componentes/busca-clientes";
import { SeloContato } from "@/modulos/crm/componentes/selo-contato";
import { listarClientes } from "@/modulos/crm/dados";
import { diasDesde, nivelContato, situacaoPacote } from "@/modulos/crm/dominio";
import { exigirProfissional } from "@/modulos/crm/sessao";
import { carregarClientesExemplo } from "./acoes";

export const metadata = { title: "Clientes" };

type Props = { searchParams: Promise<{ q?: string }> };

export default function PaginaClientes({ searchParams }: Props) {
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
        <Link
          href="/clientes/novo"
          className="botao-primario"
        >
          <Icone nome="mais" />
          Novo cliente
        </Link>
      </div>
      <Suspense fallback={<EsqueletoLista />}>
        <ListaClientes searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ListaClientes({ searchParams }: Props) {
  const { config } = await exigirProfissional();
  const { q = "" } = await searchParams;
  const clientes = await listarClientes(q);
  const agora = new Date();

  if (!q && clientes.length === 0) return <SemClientes />;

  return (
    <>
      <div className="mb-4">
        <BuscaClientes inicial={q} />
      </div>

      {clientes.length === 0 ? (
        <p className="cartao p-6 text-center text-stone-600">
          Nenhum cliente com “{q}”.
        </p>
      ) : (
        <ul className="cartao divide-y divide-stone-200 overflow-hidden">
          {clientes.map((c) => {
            const dias = diasDesde(c.ultimo_contato_em, agora);
            const pacote = situacaoPacote(c, agora, config);
            return (
              <li key={c.id}>
                <Link
                  href={`/clientes/${c.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 active:bg-stone-100"
                >
                  <Avatar nome={c.nome} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold">{c.nome}</p>
                    {c.objetivo && <p className="truncate text-sm text-stone-600">{c.objetivo}</p>}
                    {pacote?.alerta && (
                      <p className="mt-0.5 text-sm text-amber-800">{pacote.textos[0]}</p>
                    )}
                  </div>
                  <SeloContato dias={dias} nivel={nivelContato(dias, config)} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function SemClientes() {
  return (
    <div className="cartao p-6 text-center">
      <p className="text-lg font-semibold">Nenhum cliente ainda</p>
      <p className="mt-1 text-stone-600">Cadastre o primeiro ou carregue clientes fictícios para testar.</p>
      <div className="mt-5 flex flex-col gap-2">
        <Link href="/clientes/novo" className="botao-primario">
          Cadastrar cliente
        </Link>
        <form action={carregarClientesExemplo}>
          <button type="submit" className="botao-secundario w-full">
            Carregar 4 clientes de exemplo
          </button>
        </form>
      </div>
    </div>
  );
}

function EsqueletoLista() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Carregando clientes">
      <div className="h-12 animate-pulse rounded-xl bg-stone-200/70" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[68px] animate-pulse rounded-xl bg-stone-200/70" />
      ))}
    </div>
  );
}
