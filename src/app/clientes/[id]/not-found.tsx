import Link from "next/link";

export default function ClienteNaoEncontrado() {
  return (
    <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-stone-200">
      <p className="text-lg font-semibold">Cliente não encontrado</p>
      <p className="mt-1 text-stone-600">Ele pode ter sido removido, ou o link está errado.</p>
      <Link href="/clientes" className="mt-4 inline-block font-semibold text-marca">
        Voltar para a lista
      </Link>
    </div>
  );
}
