import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BotaoCopiar } from "@/modulos/crm/componentes/botao-copiar";
import { SeloContato } from "@/modulos/crm/componentes/selo-contato";
import { listarAtendimentos, obterCliente, ultimaMensagemSugerida } from "@/modulos/crm/dados";
import {
  ROTULO_TIPO_MENSAGEM,
  diasDesde,
  formatarCampo,
  formatarData,
  nivelContato,
  situacaoPacote,
} from "@/modulos/crm/dominio";
import { exigirProfissional } from "@/modulos/crm/sessao";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> };

export default function PaginaCliente({ params, searchParams }: Props) {
  return (
    <>
      <Link href="/clientes" className="mb-3 inline-block py-1 text-sm text-stone-600">
        ← Clientes
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" />}>
        <PerfilCliente params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PerfilCliente({ params, searchParams }: Props) {
  const { config } = await exigirProfissional();
  const { id } = await params;
  const salvo = (await searchParams).salvo === "1";
  const cliente = await obterCliente(id);
  if (!cliente) notFound();

  const [atendimentos, mensagem] = await Promise.all([
    listarAtendimentos(cliente.id),
    ultimaMensagemSugerida(cliente.id),
  ]);

  const agora = new Date();
  const dias = diasDesde(cliente.ultimo_contato_em, agora);
  const pacote = situacaoPacote(cliente, agora, config);
  const campos = config.camposPerfil
    .map((campo) => ({ campo, valor: formatarCampo(campo, cliente.dados?.[campo.chave]) }))
    .filter((c) => c.valor !== null);

  return (
    <div className="flex flex-col gap-4">
      {/* Cabeçalho */}
      <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{cliente.nome}</h1>
            {cliente.telefone && <p className="mt-0.5 text-stone-600">{cliente.telefone}</p>}
          </div>
          <SeloContato dias={dias} nivel={nivelContato(dias, config)} />
        </div>
        {cliente.objetivo && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Objetivo</p>
            <p className="mt-0.5 text-base">{cliente.objetivo}</p>
          </div>
        )}
        {cliente.proximo_contato_em && (
          <p className="mt-3 text-sm text-stone-600">
            Próximo contato sugerido: <strong>{formatarData(cliente.proximo_contato_em)}</strong>
          </p>
        )}
      </section>

      {salvo && (
        <p className="rounded-2xl bg-emerald-50 p-4 font-medium text-emerald-900 ring-1 ring-emerald-200" role="status">
          ✓ Atendimento salvo no perfil.
        </p>
      )}

      {/* Gravar atendimento */}
      <Link
        href={`/clientes/${cliente.id}/gravar`}
        className="flex items-center justify-center gap-2 rounded-2xl bg-marca px-4 py-4 text-lg font-semibold text-white shadow-sm active:scale-[0.99]"
      >
        🎙️ Gravar atendimento
      </Link>

      {/* Pontos de atenção */}
      {cliente.pontos_de_atencao.length > 0 && (
        <section className="rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <h2 className="font-semibold text-amber-900">Pontos de atenção</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-950">
            {cliente.pontos_de_atencao.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Última mensagem sugerida */}
      {mensagem && (
        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Mensagem sugerida</h2>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-stone-600">
              {ROTULO_TIPO_MENSAGEM[mensagem.tipo]}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line rounded-xl bg-emerald-50 p-4 text-stone-800">{mensagem.texto}</p>
          <div className="mt-3">
            <BotaoCopiar texto={mensagem.texto} />
          </div>
        </section>
      )}

      {/* Dados e pacote */}
      {(campos.length > 0 || pacote) && (
        <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
          <h2 className="font-semibold">Dados</h2>
          {campos.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              {campos.map(({ campo, valor }) => (
                <div key={campo.chave} className={campo.tipo === "lista" ? "col-span-2" : ""}>
                  <dt className="text-xs text-stone-500">{campo.rotulo}</dt>
                  <dd className="font-medium">{valor}</dd>
                </div>
              ))}
            </dl>
          )}
          {pacote && (
            <div className={`mt-4 rounded-xl p-3 ${pacote.alerta ? "bg-amber-50 text-amber-900" : "bg-stone-50 text-stone-700"}`}>
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">Pacote</p>
              {pacote.textos.map((t) => (
                <p key={t} className="mt-0.5">
                  {pacote.alerta ? "⚠ " : ""}
                  {t}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Linha do tempo */}
      <section className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <h2 className="font-semibold">Histórico de atendimentos</h2>
        {atendimentos.length === 0 ? (
          <p className="mt-2 text-stone-600">Nenhum atendimento registrado ainda.</p>
        ) : (
          <ol className="mt-4 space-y-5 border-l-2 border-emerald-100 pl-5">
            {atendimentos.map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-marca ring-4 ring-white" />
                <p className="text-sm font-semibold text-stone-500">
                  {formatarData(a.data)}
                  {!a.confirmado && (
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                      aguardando revisão
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-stone-800">{a.resumo ?? "Sem resumo."}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {cliente.consentimento_em && (
        <p className="text-center text-xs text-stone-500">
          Consentimento para registro declarado em {formatarData(cliente.consentimento_em)}.
        </p>
      )}
    </div>
  );
}
