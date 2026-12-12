// Recebe o áudio de um atendimento, manda para a IA e devolve os campos para
// revisão. NADA é salvo aqui: o áudio só existe na memória desta requisição e
// os dados só vão para o banco depois que a profissional revisar.
import { obterCliente } from "@/modulos/crm/dados";
import { verificarProfissional } from "@/modulos/crm/sessao";
import { ErroIA, extrairAtendimentoDoAudio } from "@/modulos/ia/gemini";

export const maxDuration = 60;

const TAMANHO_MAXIMO = 4 * 1024 * 1024; // ~4 MB (limite de corpo na Vercel é 4,5 MB)
const FORMATOS = ["audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg", "audio/wav", "audio/aac", "audio/x-m4a"];

const MENSAGENS: Record<ErroIA["codigo"], { status: number; erro: string }> = {
  sem_chave: { status: 503, erro: "A IA ainda não foi configurada. Avise o suporte." },
  limite: { status: 429, erro: "Muitos pedidos agora. Aguarde um minuto e tente de novo." },
  sem_fala: { status: 422, erro: "Não consegui entender o áudio. Grave de novo, falando perto do celular." },
  falha: { status: 502, erro: "A IA não respondeu. Tente de novo em instantes." },
};

function erro(status: number, mensagem: string) {
  return Response.json({ erro: mensagem }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const profissional = await verificarProfissional();
  if (profissional === "sem_login") return erro(401, "Sua sessão expirou. Entre de novo.");
  if (profissional === "sem_acesso") return erro(403, "Seu acesso não está ativo.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return erro(400, "Envio inválido.");
  }

  const audio = form.get("audio");
  const clienteId = String(form.get("clienteId") ?? "");
  if (!(audio instanceof File) || audio.size === 0) return erro(400, "Nenhum áudio recebido.");
  if (audio.size > TAMANHO_MAXIMO) return erro(413, "Áudio longo demais. Grave até 5 minutos.");

  const mimeType = audio.type.split(";")[0].trim().toLowerCase();
  if (!FORMATOS.includes(mimeType)) return erro(415, "Formato de áudio não suportado neste aparelho.");

  // Pela sessão do profissional: o RLS garante que o cliente é dele.
  const cliente = await obterCliente(clienteId);
  if (!cliente) return erro(404, "Cliente não encontrado.");

  try {
    const base64 = Buffer.from(await audio.arrayBuffer()).toString("base64");
    const extracao = await extrairAtendimentoDoAudio({ base64, mimeType }, profissional.config, {
      nome: cliente.nome,
      objetivo: cliente.objetivo,
      dados: cliente.dados ?? {},
      pontos_de_atencao: cliente.pontos_de_atencao,
    });
    return Response.json({ extracao }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const { status, erro: mensagem } = MENSAGENS[e instanceof ErroIA ? e.codigo : "falha"];
    return erro(status, mensagem);
  }
}
