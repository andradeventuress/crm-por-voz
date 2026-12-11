export const metadata = { title: "Sem conexão" };

export default function PaginaOffline() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-10 text-center">
      <p className="text-5xl" aria-hidden>
        📶
      </p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Sem conexão</h1>
      <p className="mt-2 text-stone-600">
        Os dados dos seus clientes ficam guardados com segurança no servidor, não no aparelho. Assim que a internet
        voltar, é só tentar de novo.
      </p>
      {/* Link simples de propósito: recarga completa, que é o que funciona após ficar offline. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/clientes" className="mt-8 w-full rounded-xl bg-marca px-4 py-3 font-semibold text-white">
        Tentar de novo
      </a>
    </main>
  );
}
