import Link from "next/link";

export default function ClienteNaoEncontrado() {
  return (
    <div className="cartao p-6 text-center">
      <p className="text-lg font-semibold">Cliente não encontrado</p>
      <p className="mt-1 text-stone-600">Ele pode ter sido removido, ou o link está errado.</p>
      <Link href="/clientes" className="mt-4 inline-block font-semibold text-marca">
        Voltar para a lista
      </Link>
    </div>
  );
}
