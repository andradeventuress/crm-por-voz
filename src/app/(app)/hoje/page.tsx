import Link from "next/link";
import { Suspense } from "react";
import { marca } from "@/marca";
import { ConviteInstalar } from "@/modulos/pwa/convite-instalar";
import { Avatar } from "@/modulos/crm/componentes/avatar";
import { DesfazerEnvio } from "@/modulos/crm/componentes/desfazer-envio";
import { EditorMensagem } from "@/modulos/crm/componentes/editor-mensagem";
import { Icone } from "@/modulos/crm/componentes/icones";
import { listarClientes, listarEnvios } from "@/modulos/crm/dados";
import { diaLocal, diasEntreDias, formatarData, situacaoPacote } from "@/modulos/crm/dominio";
import { ROTULO_TIPO, formatarHora, mensagensDoDia, primeiroNome } from "@/modulos/crm/mensagens";
import { exigirProfissional } from "@/modulos/crm/sessao";

export const metadata = { title: "Hoje" };

const DIAS_DE_HISTORICO = 180;

export default function PaginaHoje() {
  return (
    <Suspense fallback={<Esqueleto />}>
      <PainelHoje />
    </Suspense>
  );
}

async function PainelHoje() {
  const { config, nome } = await exigirProfissional();
  const agora = new Date();
  const [clientes, envios] = await Promise.all([
    listarClientes(),
    listarEnvios(new Date(agora.getTime() - DIAS_DE_HISTORICO * 86_400_000)),
  ]);

  const hoje = diaLocal(agora);
  const mensagens = mensagensDoDia(clientes, envios, agora, config);
  const enviadasHoje = envios.filter((e) => diaLocal(new Date(e.enviada_em)) === hoje);
  const nomes = new Map(clientes.map((c) => [c.id, c.nome]));
  const consultas = clientes
    .filter(
      (c) => c.proximo_contato_em && c.proximo_contato_em >= hoje && diasEntreDias(hoje, c.proximo_contato_em) <= 7,
    )
    .sort((a, b) =>
      `${a.proximo_contato_em}${a.proximo_contato_hora ?? "99"}`.localeCompare(
        `${b.proximo_contato_em}${b.proximo_contato_hora ?? "99"}`,
      ),
    );
  const pacotes = clientes.flatMap((c) => {
    const p = situacaoPacote(c, agora, config);
    return p?.alerta ? [{ id: c.id, nome: c.nome, texto: p.textos.join(" · ") }] : [];
  });

  const dataDeHoje = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(agora);

  return (
    <>
      <header className="mb-6">
        <p className="text-sm text-stone-600 first-letter:uppercase">{dataDeHoje}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{nome ? `Olá, ${primeiroNome(nome)}` : "Olá"}</h1>
      </header>
      <ConviteInstalar nomeApp={marca.nomeCurto} />

      <section aria-labelledby="mensagens" className="mb-8">
        <h2 id="mensagens" className="titulo-secao mb-3">
          Mensagens para enviar{mensagens.length > 0 && ` (${mensagens.length})`}
        </h2>
        {mensagens.length === 0 ? (
          <div className="cartao p-5">
            <p className="font-medium">Nenhuma mensagem pendente</p>
            <p className="mt-1 text-sm text-stone-600">
              Os lembretes aparecem aqui uma semana antes, um dia antes e no dia de cada consulta.
            </p>
            {clientes.length === 0 && (
              <Link href="/clientes" className="botao-primario mt-4">
                Cadastrar clientes
              </Link>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {mensagens.map((m) => (
              <li key={`${m.clienteId}-${m.tipo}-${m.referencia}`} className="cartao p-4 sm:p-5">
                <div className="mb-3 flex items-center gap-3">
                  <Avatar nome={m.nome} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/clientes/${m.clienteId}`} className="block truncate font-semibold hover:underline">
                      {m.nome}
                    </Link>
                    <p className="text-sm text-stone-600">{m.motivo}</p>
                  </div>
                </div>
                <EditorMensagem
                  clienteId={m.clienteId}
                  nome={m.nome}
                  telefone={m.telefone}
                  tipo={m.tipo}
                  referencia={m.referencia}
                  textoInicial={m.texto}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {enviadasHoje.length > 0 && (
        <section aria-labelledby="enviadas" className="mb-8">
          <h2 id="enviadas" className="titulo-secao mb-3">
            Enviadas hoje
          </h2>
          <ul className="cartao divide-y divide-stone-200">
            {enviadasHoje.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-2">
                <Icone nome="check" className="h-5 w-5 text-emerald-700" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{nomes.get(e.cliente_id)}</p>
                  <p className="text-sm text-stone-600">{ROTULO_TIPO[e.tipo]}</p>
                </div>
                <DesfazerEnvio id={e.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {consultas.length > 0 && (
        <section aria-labelledby="consultas" className="mb-8">
          <h2 id="consultas" className="titulo-secao mb-3">
            Consultas nos próximos 7 dias
          </h2>
          <ul className="cartao divide-y divide-stone-200">
            {consultas.map((c) => (
              <LinhaCliente
                key={c.id}
                id={c.id}
                nome={c.nome}
                detalhe={[
                  formatarData(c.proximo_contato_em!),
                  formatarHora(c.proximo_contato_hora) ?? "sem horário",
                ].join(" · ")}
              />
            ))}
          </ul>
        </section>
      )}

      {pacotes.length > 0 && (
        <section aria-labelledby="pacotes">
          <h2 id="pacotes" className="titulo-secao mb-3">
            Pacotes terminando
          </h2>
          <ul className="cartao divide-y divide-stone-200">
            {pacotes.map((p) => (
              <LinhaCliente key={p.id} id={p.id} nome={p.nome} detalhe={p.texto} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function LinhaCliente({ id, nome, detalhe }: { id: string; nome: string; detalhe: string }) {
  return (
    <li>
      <Link href={`/clientes/${id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{nome}</p>
          <p className="text-sm text-stone-600">{detalhe}</p>
        </div>
        <Icone nome="avancar" className="h-4 w-4 text-stone-400" />
      </Link>
    </li>
  );
}

function Esqueleto() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Carregando">
      <div className="mb-4 h-14 w-56 animate-pulse rounded-lg bg-stone-200/70" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-52 animate-pulse rounded-xl bg-stone-200/70" />
      ))}
    </div>
  );
}
