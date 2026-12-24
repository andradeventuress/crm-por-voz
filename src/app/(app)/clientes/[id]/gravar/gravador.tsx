"use client";

// Grava o áudio no próprio aparelho, manda para a IA e mostra a revisão.
// O áudio fica só na memória do navegador até ser enviado e é descartado
// assim que a IA responde. Nada vai para o banco sem a profissional revisar.
import { useEffect, useRef, useState, useTransition } from "react";
import { formatarCampo } from "@/modulos/crm/dominio";
import { Icone } from "@/modulos/crm/componentes/icones";
import type { ExtracaoAtendimento } from "@/modulos/crm/extracao";
import type { CampoPerfil } from "@/modulos/crm/profissoes";
import { salvarAtendimentoRevisado } from "./acoes";

type ClienteGravacao = {
  id: string;
  nome: string;
  objetivo: string | null;
  dados: Record<string, unknown>;
  pontos_de_atencao: string[];
  proximo_contato_em: string | null;
  proximo_contato_hora: string | null;
  temPacoteDeConsultas: boolean;
  consentimento: string | null;
};

type Etapa =
  | { tipo: "pronto" }
  | { tipo: "gravando"; inicio: number }
  | { tipo: "enviando" }
  | { tipo: "erro"; mensagem: string; podeReenviar: boolean }
  | { tipo: "revisao"; extracao: ExtracaoAtendimento };

const DURACAO_MAXIMA_S = 5 * 60;
const DURACAO_MINIMA_S = 2;
const FORMATOS = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

function formatoSuportado(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return FORMATOS.find((f) => MediaRecorder.isTypeSupported(f));
}

function relogio(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function Gravador({ cliente, campos }: { cliente: ClienteGravacao; campos: CampoPerfil[] }) {
  const [etapa, setEtapa] = useState<Etapa>({ tipo: "pronto" });
  const [segundos, setSegundos] = useState(0);
  const gravador = useRef<MediaRecorder | null>(null);
  const microfone = useRef<MediaStream | null>(null);
  const pedacos = useRef<Blob[]>([]);
  const audio = useRef<Blob | null>(null);

  // Libera o microfone se a pessoa sair da tela no meio da gravação.
  useEffect(() => () => microfone.current?.getTracks().forEach((t) => t.stop()), []);

  // Relógio da gravação + parada automática no tempo máximo.
  useEffect(() => {
    if (etapa.tipo !== "gravando") return;
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - etapa.inicio) / 1000);
      setSegundos(s);
      if (s >= DURACAO_MAXIMA_S) gravador.current?.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [etapa]);

  async function enviar() {
    const blob = audio.current;
    if (!blob) return;
    setEtapa({ tipo: "enviando" });
    const extensao = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const form = new FormData();
    form.append("clienteId", cliente.id);
    form.append("audio", new File([blob], `atendimento.${extensao}`, { type: blob.type }));

    try {
      const resposta = await fetch("/api/atendimentos/processar", { method: "POST", body: form });
      const corpo = await resposta.json().catch(() => ({}));
      if (!resposta.ok || !corpo.extracao) {
        setEtapa({
          tipo: "erro",
          mensagem: corpo.erro ?? "Algo deu errado. Tente de novo.",
          podeReenviar: resposta.status >= 500 || resposta.status === 429,
        });
        return;
      }
      audio.current = null; // descarta o áudio: a partir daqui só existe o texto
      setEtapa({ tipo: "revisao", extracao: corpo.extracao });
    } catch {
      setEtapa({ tipo: "erro", mensagem: "Sem conexão. Confira a internet e tente de novo.", podeReenviar: true });
    }
  }

  async function comecar() {
    const mimeType = formatoSuportado();
    if (!navigator.mediaDevices?.getUserMedia || !mimeType) {
      setEtapa({ tipo: "erro", mensagem: "Este navegador não grava áudio. Atualize o navegador do celular.", podeReenviar: false });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      microfone.current = stream;
      pedacos.current = [];
      const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) pedacos.current.push(e.data);
      };
      const inicio = Date.now();
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        microfone.current = null;
        const duracao = Math.floor((Date.now() - inicio) / 1000);
        if (duracao < DURACAO_MINIMA_S) {
          setEtapa({ tipo: "erro", mensagem: "A gravação ficou curta demais. Fale um pouco mais.", podeReenviar: false });
          return;
        }
        audio.current = new Blob(pedacos.current, { type: rec.mimeType || mimeType });
        pedacos.current = [];
        void enviar();
      };
      gravador.current = rec;
      rec.start(1000);
      setSegundos(0);
      setEtapa({ tipo: "gravando", inicio });
    } catch (e) {
      const negado = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setEtapa({
        tipo: "erro",
        mensagem: negado
          ? "O microfone foi bloqueado. Libere o microfone para este app nas configurações do navegador."
          : "Não consegui acessar o microfone.",
        podeReenviar: false,
      });
    }
  }

  if (etapa.tipo === "revisao") {
    return (
      <Revisao
        cliente={cliente}
        campos={campos}
        extracao={etapa.extracao}
        onDescartar={() => setEtapa({ tipo: "pronto" })}
      />
    );
  }

  return (
    <section className="flex flex-col items-center gap-6 cartao px-5 py-10 text-center">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Atendimento de {cliente.nome}</h1>
        <p className="mt-1 text-stone-600">
          Conte como foi a consulta: medidas, dificuldades, combinados e quando é o retorno.
        </p>
      </div>

      {etapa.tipo === "gravando" ? (
        <>
          <p className="font-mono text-4xl tabular-nums" aria-live="polite">
            {relogio(segundos)}
          </p>
          <button
            type="button"
            onClick={() => gravador.current?.stop()}
            className="flex h-36 w-36 items-center justify-center rounded-full bg-red-600 text-lg font-semibold text-white shadow-lg ring-8 ring-red-100 active:scale-95"
          >
            <span className="flex flex-col items-center gap-2">
              <span className="h-8 w-8 rounded-md bg-white" aria-hidden />
              Parar
            </span>
          </button>
          <p className="text-sm text-stone-600">Até {DURACAO_MAXIMA_S / 60} minutos. Toque em parar quando terminar.</p>
        </>
      ) : etapa.tipo === "enviando" ? (
        <div className="flex flex-col items-center gap-4 py-6" aria-live="polite">
          <span className="h-14 w-14 animate-spin rounded-full border-4 border-marca/20 border-t-marca" aria-hidden />
          <p className="text-lg font-medium">Organizando o atendimento…</p>
          <p className="text-sm text-stone-600">Leva alguns segundos.</p>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={comecar}
            className="flex h-36 w-36 items-center justify-center rounded-full bg-marca text-lg font-semibold text-white shadow-lg ring-8 ring-marca/15 active:scale-95"
          >
            <span className="flex flex-col items-center gap-1">
              <Icone nome="microfone" className="h-10 w-10" />
              Gravar
            </span>
          </button>
          {etapa.tipo === "erro" && (
            <div className="w-full rounded-xl bg-red-50 p-4 text-red-800" role="alert">
              <p>{etapa.mensagem}</p>
              {etapa.podeReenviar && (
                <button type="button" onClick={enviar} className="botao-secundario mt-3">
                  Enviar a mesma gravação de novo
                </button>
              )}
            </div>
          )}
        </>
      )}

      <p className="text-xs text-stone-600">
        {cliente.consentimento
          ? `Consentimento para registro declarado em ${cliente.consentimento}. `
          : ""}
        O áudio não fica guardado: só o texto que você revisar.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Revisão campo a campo
// ---------------------------------------------------------------------------

function valorParaTexto(campo: CampoPerfil, valor: unknown): string {
  if (valor === undefined || valor === null) return "";
  if (Array.isArray(valor)) return valor.join(", ");
  if (campo.tipo === "numero") return String(valor).replace(".", ",");
  return String(valor);
}

function Revisao({
  cliente,
  campos,
  extracao,
  onDescartar,
}: {
  cliente: ClienteGravacao;
  campos: CampoPerfil[];
  extracao: ExtracaoAtendimento;
  onDescartar: () => void;
}) {
  const [resumo, setResumo] = useState(extracao.resumo);
  const [objetivo, setObjetivo] = useState(extracao.objetivo ?? cliente.objetivo ?? "");
  const [dados, setDados] = useState<Record<string, string>>(() =>
    Object.fromEntries(campos.map((c) => [c.chave, valorParaTexto(c, extracao.dados[c.chave])])),
  );
  const [pontos, setPontos] = useState(
    [...cliente.pontos_de_atencao, ...extracao.novos_pontos_de_atencao].join("\n"),
  );
  const [proximo, setProximo] = useState(extracao.proximo_contato_em ?? cliente.proximo_contato_em ?? "");
  // O horário antigo só vale enquanto a data for a mesma.
  const [hora, setHora] = useState(
    extracao.proximo_contato_hora ??
      (!extracao.proximo_contato_em || extracao.proximo_contato_em === cliente.proximo_contato_em
        ? (cliente.proximo_contato_hora?.slice(0, 5) ?? "")
        : ""),
  );
  const [contarPacote, setContarPacote] = useState(cliente.temPacoteDeConsultas);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  function salvar() {
    setErro(null);
    const preenchidos = Object.fromEntries(
      campos
        .filter((c) => dados[c.chave]?.trim())
        .map((c) => [c.chave, c.tipo === "lista" ? dados[c.chave].split(",") : dados[c.chave].trim()]),
    );
    iniciar(async () => {
      const r = await salvarAtendimentoRevisado(cliente.id, {
        transcricao: extracao.transcricao,
        resumo,
        objetivo,
        dados: preenchidos,
        pontos: pontos.split("\n"),
        proximoContato: proximo,
        proximaHora: hora,
        contarPacote,
        original: extracao,
      });
      if (r?.erro) setErro(r.erro);
    });
  }

  const sugeridoPelaIA = (chave: string) => extracao.dados[chave] !== undefined;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
      className="flex flex-col gap-4"
    >
      <div className="rounded-xl bg-emerald-50 p-4 text-emerald-900">
        <p className="font-semibold">Confira antes de salvar</p>
        <p className="text-sm">
          A IA preencheu o que entendeu do áudio. Corrija o que precisar. Os campos marcados com{" "}
          <span className="rounded bg-emerald-200 px-1 text-xs font-semibold">IA</span> vieram da gravação.
        </p>
      </div>

      <section className="flex flex-col gap-4 cartao p-5">
        <label className="flex flex-col gap-1.5">
          <span className="font-medium">Resumo do atendimento *</span>
          <textarea value={resumo} onChange={(e) => setResumo(e.target.value)} rows={4} maxLength={1500} required className="campo" />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 font-medium">
            Objetivo
            {extracao.objetivo && <SeloIA />}
          </span>
          <input value={objetivo} onChange={(e) => setObjetivo(e.target.value)} maxLength={500} className="campo" />
        </label>

        <fieldset>
          <legend className="mb-1.5 flex items-center gap-2 font-medium">
            Próxima consulta
            {extracao.proximo_contato_em && <SeloIA />}
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={proximo} onChange={(e) => setProximo(e.target.value)} aria-label="Data da próxima consulta" className="campo min-w-0" />
            <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Horário da próxima consulta" className="campo min-w-0" />
          </div>
        </fieldset>
      </section>

      <section className="flex flex-col gap-4 cartao p-5">
        <div>
          <h2 className="font-semibold">Dados</h2>
          <p className="text-sm text-stone-600">Deixe em branco para manter o valor atual.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {campos.map((campo) => {
            const atual = formatarCampo(campo, cliente.dados[campo.chave]);
            return (
              <label key={campo.chave} className={`flex flex-col gap-1.5 ${campo.tipo !== "numero" ? "col-span-2" : ""}`}>
                <span className="flex items-center gap-2 text-sm font-medium">
                  {campo.rotulo}
                  {campo.tipo === "numero" && campo.unidade ? ` (${campo.unidade})` : ""}
                  {sugeridoPelaIA(campo.chave) && <SeloIA />}
                </span>
                <input
                  value={dados[campo.chave] ?? ""}
                  onChange={(e) => setDados((d) => ({ ...d, [campo.chave]: e.target.value }))}
                  inputMode={campo.tipo === "numero" ? "decimal" : "text"}
                  placeholder={campo.tipo === "lista" ? "Separe por vírgula" : ""}
                  className="campo"
                />
                {atual && <span className="text-xs text-stone-600">Atual: {atual}</span>}
              </label>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 font-semibold text-amber-900">
            Pontos de atenção
            {extracao.novos_pontos_de_atencao.length > 0 && <SeloIA />}
          </span>
          <span className="text-sm text-amber-900/80">Um por linha. Apague o que não vale mais.</span>
          <textarea value={pontos} onChange={(e) => setPontos(e.target.value)} rows={4} className="campo" />
        </label>
      </section>

      {cliente.temPacoteDeConsultas && (
        <label className="flex items-center gap-3 cartao p-5">
          <input
            type="checkbox"
            checked={contarPacote}
            onChange={(e) => setContarPacote(e.target.checked)}
            className="h-5 w-5 accent-marca"
          />
          <span>Contar como uma consulta do pacote</span>
        </label>
      )}

      <details className="cartao p-5">
        <summary className="cursor-pointer font-medium">Ver transcrição do áudio</summary>
        <p className="mt-3 whitespace-pre-line text-stone-700">{extracao.transcricao}</p>
      </details>

      {erro && (
        <p className="rounded-xl bg-red-50 p-4 text-red-800" role="alert">
          {erro}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 flex gap-3 bg-[var(--cor-fundo)]/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <button
          type="button"
          onClick={() => {
            if (confirm("Descartar esta gravação? Nada será salvo.")) onDescartar();
          }}
          disabled={salvando}
          className="botao-secundario"
        >
          Descartar
        </button>
        <button type="submit" disabled={salvando} className="botao-primario flex-1">
          {salvando ? "Salvando…" : "Salvar no perfil"}
        </button>
      </div>
    </form>
  );
}

function SeloIA() {
  return <span className="rounded bg-emerald-200 px-1.5 text-xs font-semibold text-emerald-900">IA</span>;
}
