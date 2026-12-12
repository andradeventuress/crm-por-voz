// Roda antes de cada página: renova a sessão do Supabase (cookies) e
// manda quem não está logado para /entrar. É só uma checagem rápida;
// a proteção de verdade é o RLS no banco e a checagem em cada página.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rotas abertas sem login. Arquivos do app instalável (manifesto, ícones,
// service worker, tela offline) precisam estar aqui, senão o celular não
// consegue instalar o app.
const ROTAS_PUBLICAS = [
  "/entrar",
  "/auth",
  "/offline",
  "/manifest.webmanifest",
  "/sw.js",
  "/icon",
  "/apple-icon",
  "/icones/",
];

export async function proxy(request: NextRequest) {
  const url = request.nextUrl;

  // Se o Supabase devolver o link mágico para a raiz (?code=...),
  // encaminha para a rota que conclui o login.
  if (url.pathname === "/" && url.searchParams.has("code")) {
    const destino = url.clone();
    destino.pathname = "/auth/confirmar";
    return NextResponse.redirect(destino);
  }

  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesParaGravar) {
          cookiesParaGravar.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          cookiesParaGravar.forEach(({ name, value, options }) =>
            resposta.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Não colocar nada entre a criação do cliente e getClaims().
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);
  const publica = ROTAS_PUBLICAS.some((r) => url.pathname.startsWith(r));

  // Rotas de API respondem 401 por conta própria (JSON), em vez de redirecionar.
  if (!logado && !publica && !url.pathname.startsWith("/api/")) {
    const destino = url.clone();
    destino.pathname = "/entrar";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  if (logado && url.pathname === "/entrar") {
    const destino = url.clone();
    destino.pathname = "/clientes";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
