import { Cabecalho } from "@/modulos/crm/componentes/cabecalho";

export default function LayoutClientes({ children }: LayoutProps<"/clientes">) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-4">{children}</main>
    </>
  );
}
