export const metadata = { title: "Acesso não liberado" };

export default function PaginaSemAcesso() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Acesso não liberado</h1>
      <p className="mt-3 text-stone-700">
        Este app é exclusivo para quem tem a plataforma. Sua conta ainda não tem um acesso ativo, ou ele foi
        suspenso.
      </p>
      <p className="mt-2 text-stone-700">Se você já comprou, fale com o suporte da plataforma para liberar.</p>
      <form action="/sair" method="post" className="mt-8">
        <button type="submit" className="w-full rounded-xl px-4 py-3 font-semibold text-stone-700 ring-1 ring-stone-300">
          Sair
        </button>
      </form>
    </main>
  );
}
