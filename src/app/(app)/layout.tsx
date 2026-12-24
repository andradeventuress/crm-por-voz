import { Suspense } from "react";
import { Barras, Navegacao } from "@/modulos/crm/componentes/navegacao";

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<Barras caminho="" />}>
        <Navegacao />
      </Suspense>
      <div className="flex-1 lg:pl-60">
        <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] lg:px-8 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>
    </>
  );
}
