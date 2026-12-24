import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/modulos/crm/componentes/avatar";
import { Icone } from "@/modulos/crm/componentes/icones";
import { NovaMensagem } from "@/modulos/crm/componentes/nova-mensagem";
import { SeloContato } from "@/modulos/crm/componentes/selo-contato";
import { Voltar } from "@/modulos/crm/componentes/voltar";
import { listarAtendimentos, listarEnviosDoCliente, obterCliente } from "@/modulos/crm/dados";
import { diaLocal, diasDesde, formatarCampo, formatarData, nivelContato, situacaoPacote } from "@/modulos/crm/dominio";
import {
  ROTULO_TIPO,
  TIPOS_MENSAGEM,
  formatarHora,
  mensagensDoDia,
  textoPadrao,
  type TipoMensagem,
} from "@/modulos/crm/mensagens";
import { exigirProfissional } from "@/modulos/crm/sessao";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ salvo?: string }> };

export default function PaginaCliente({ params, searchParams }: Props) {
  return (
    <>
      <Voltar href="/clientes">Clientes</Voltar>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-stone-200/70" />}>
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

  const [atendimentos, envios] = await Promise.all([listarAtendimentos(cliente.id), listarEnviosDoCliente(cliente.id)]);

  const agora = new Date();
  const dias = diasDesde(cliente.ultimo_contato_em, agora);
  const pacote = situacaoPacote(cliente, agora, config);
  const campos = config.camposPerfil
    .map((campo) => ({ campo, valor: formatarCampo(campo, cliente.dados?.[campo.chave]) }))
    .filter((c) => c.valor !== null);
  const hora = formatarHora(cliente.proximo_contato_hora);

  const textos = Object.fromEntries(TIPOS_MENSAGEM.map((t) => [t, textoPadrao(t, cliente, config)])) as Record<
    TipoMensagem,
    string
  >;
  const sugerida = mensagensDoDia([cliente], [], agora, config)[0]?.tipo;
  const inicial = sugerida && !sugerida.startsWith("lembrete_") ? sugerida : "follow_up";

  return (
    <div className="flex flex-col gap-4">
      {salvo && (
        <p
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 font-medium text-emerald-900"
          role="status"
        >
          <Icone nome="check" />
          Atendimento salvo no perfil
        </p>
      )}

      <section className="cartao p-5">
        <div className="flex items-start gap-4">
          <Avatar nome={cliente.nome} grande />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight">{cliente.nome}</h1>
            <p className="mt-0.5 text-stone-600">{cliente.telefone ?? "Sem WhatsApp cadastrado"}</p>
          </div>
          <Link
            href={`/clientes/${cliente.id}/editar`}
            aria-label="Editar cliente"
            className="-mr-2 -mt-1 flex h-11 w-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"
          >
            <Icone nome="editar" />
          </Link>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-stone-600">Último atendimento</dt>
            <dd className="mt-1">
              <SeloContato dias={dias} nivel={nivelContato(dias, config)} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-stone-600">Próxima consulta</dt>
            <dd className="mt-1 font-medium">
              {cliente.proximo_contato_em ? (
                `${formatarData(cliente.proximo_contato_em)}${hora ? `, às ${hora}` : ""}`
              ) : (
                <Link href={`/clientes/${cliente.id}/editar`} className="text-marca underline underline-offset-4">
                  Marcar data
                </Link>
              )}
            </dd>
          </div>
          {cliente.objetivo && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-stone-600">Objetivo</dt>
              <dd className="mt-1">{cliente.objetivo}</dd>
            </div>
          )}
        </dl>
        <Link href={`/clientes/${cliente.id}/gravar`} className="botao-primario mt-5 min-h-13 w-full text-base">
          <Icone nome="microfone" />
          Gravar atendimento
        </Link>
      </section>

      {cliente.pontos_de_atencao.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 font-semibold text-amber-950">
            <Icone nome="alerta" />
            Pontos de atenção
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-950">
            {cliente.pontos_de_atencao.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="cartao p-5">
        <h2 className="titulo-secao mb-3">Enviar mensagem</h2>
        <NovaMensagem
          clienteId={cliente.id}
          nome={cliente.nome}
          telefone={cliente.telefone}
          hoje={diaLocal(agora)}
          inicial={inicial}
          textos={textos}
        />
        {envios.length > 0 && (
          <details className="mt-4 border-t border-stone-200 pt-4">
            <summary className="cursor-pointer text-sm font-medium text-stone-700">Últimas mensagens enviadas</summary>
            <ul className="mt-3 space-y-3">
              {envios.map((e) => (
                <li key={e.id} className="text-sm">
                  <p className="text-stone-600">
                    {formatarData(e.enviada_em)} · {ROTULO_TIPO[e.tipo]}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line">{e.texto}</p>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {(campos.length > 0 || pacote) && (
        <section className="cartao p-5">
          <h2 className="titulo-secao">Dados</h2>
          {campos.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              {campos.map(({ campo, valor }) => (
                <div key={campo.chave} className={campo.tipo === "lista" ? "col-span-full" : ""}>
                  <dt className="text-sm text-stone-600">{campo.rotulo}</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">{valor}</dd>
                </div>
              ))}
            </dl>
          )}
          {pacote && (
            <div
              className={`mt-4 rounded-lg p-3 text-sm ${pacote.alerta ? "bg-amber-50 text-amber-950" : "bg-stone-50 text-stone-700"}`}
            >
              {pacote.textos.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="cartao p-5">
        <h2 className="titulo-secao">Histórico de atendimentos</h2>
        {atendimentos.length === 0 ? (
          <p className="mt-2 text-stone-600">Nenhum atendimento ainda. Grave o primeiro para começar o histórico.</p>
        ) : (
          <ol className="mt-3 divide-y divide-stone-200">
            {atendimentos.map((a) => (
              <li key={a.id} className="py-3 last:pb-0">
                <p className="text-sm font-medium text-stone-600">
                  {formatarData(a.data)}
                  {!a.confirmado && " · aguardando revisão"}
                </p>
                <p className="mt-1">{a.resumo ?? "Sem resumo."}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {cliente.consentimento_em && (
        <p className="text-sm text-stone-600">
          Consentimento para registro declarado em {formatarData(cliente.consentimento_em)}.
        </p>
      )}
    </div>
  );
}
