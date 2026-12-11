// Destino do link mágico: troca o código do e-mail por uma sessão.
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;

  const supabase = await criarClienteServidor();
  let erro: unknown = null;

  if (code) {
    ({ error: erro } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && tipo) {
    ({ error: erro } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo }));
  } else {
    erro = new Error("link sem código");
  }

  if (erro) {
    return NextResponse.redirect(`${origin}/entrar?erro=link`);
  }
  return NextResponse.redirect(`${origin}/clientes`);
}
