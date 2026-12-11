// Verifica, pelo mesmo caminho que o app usa, que:
// 1) o app alcança o Supabase com as chaves do .env.local;
// 2) quem não está logado não consegue ler nenhum dado de cliente.
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

describe("conexão com o Supabase", () => {
  it("as variáveis de ambiente estão preenchidas", () => {
    expect(url).toMatch(/^https:\/\/.+\.supabase\.co$/);
    expect(chave).toBeTruthy();
  });

  it("o serviço de autenticação responde", async () => {
    const resp = await fetch(`${url}/auth/v1/health`, { headers: { apikey: chave } });
    expect(resp.ok).toBe(true);
  });

  it("login NÃO cria conta para e-mail sem acesso (CRM exclusivo)", async () => {
    const supabase = createClient(url, chave, { auth: { persistSession: false } });
    const email = `nao-comprou-${Date.now()}@example.com`;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    expect(error).not.toBeNull();
  });

  for (const tabela of ["clientes", "atendimentos", "mensagens_sugeridas", "profissionais", "acessos", "plataformas"]) {
    it(`visitante sem login não lê "${tabela}"`, async () => {
      const supabase = createClient(url, chave, { auth: { persistSession: false } });
      const { data, error } = await supabase.from(tabela).select("id").limit(1);
      // Sem login: ou o banco nega (erro de permissão) ou não devolve nada.
      expect(error?.code === "42501" || (data ?? []).length === 0).toBe(true);
    });
  }
});
