import Link from "next/link";
import { FormularioNovoCliente } from "./formulario-novo-cliente";

export const metadata = { title: "Novo cliente" };

export default function PaginaNovoCliente() {
  return (
    <>
      <Link href="/clientes" className="mb-3 inline-block py-1 text-sm text-stone-600">
        ← Clientes
      </Link>
      <h1 className="mb-5 text-2xl font-bold tracking-tight">Novo cliente</h1>
      <FormularioNovoCliente />
      <p className="mt-6 text-sm text-stone-500">
        O resto do perfil (peso, rotina, pontos de atenção) é preenchido pela IA a partir dos áudios dos atendimentos.
      </p>
    </>
  );
}
