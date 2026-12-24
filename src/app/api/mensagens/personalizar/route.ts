// Escreve uma mensagem com a IA a partir da ficha do cliente. Nada é salvo.
// É uma rota (e não uma ação do servidor) porque ações rodam em fila: enquanto
// a IA escreve, a profissional precisa poder enviar outras mensagens.
import { listarAtendimentos, obterCliente } from "@/modulos/crm/dados";
import { TIPOS_PERSONALIZAVEIS, ehTipoMensagem } from "@/modulos/crm/mensagens";
import { verificarProfissional } from "@/modulos/crm/sessao";
import { ErroIA, escreverMensagem } from "@/modulos/ia/gemini";

export const maxDuration = 60;

function responder(status: number, corpo: { erro: string } | { texto: string }) {
  return Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const profissional = await verificarProfissional();
  if (profissional === "sem_login") return responder(401, { erro: "Sua sessão expirou. Entre de novo." });
  if (profissional === "sem_acesso") return responder(403, { erro: "Seu acesso não está ativo." });

  const pedido = (await request.json().catch(() => null)) as { clienteId?: unknown; tipo?: unknown } | null;
  const tipo = pedido?.tipo;
  if (!ehTipoMensagem(tipo) || !TIPOS_PERSONALIZAVEIS.includes(tipo))
    return responder(400, { erro: "Pedido inválido." });

  try {
    const cliente = await obterCliente(String(pedido?.clienteId ?? ""));
    if (!cliente) return responder(404, { erro: "Cliente não encontrado." });
    const atendimentos = (await listarAtendimentos(cliente.id))
      .filter((a) => a.confirmado)
      .slice(0, 4)
      .map((a) => ({ data: a.data.slice(0, 10), resumo: a.resumo }));
    const texto = await escreverMensagem({
      tipo,
      config: profissional.config,
      tomDeVoz: profissional.tomDeVoz,
      atendimentos,
      contexto: {
        nome: cliente.nome,
        objetivo: cliente.objetivo,
        dados: cliente.dados ?? {},
        pontos_de_atencao: cliente.pontos_de_atencao,
      },
    });
    return responder(200, { texto });
  } catch (e) {
    if (e instanceof ErroIA && e.codigo === "limite") {
      return responder(429, { erro: "Muitos pedidos agora. Aguarde um minuto e tente de novo." });
    }
    return responder(502, { erro: "A IA não respondeu. Você pode enviar o texto que já está aqui." });
  }
}
