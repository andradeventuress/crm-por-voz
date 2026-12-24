import Link from "next/link";
import { Icone } from "./icones";

export function Voltar({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-1 mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-stone-600 hover:text-stone-900"
    >
      <Icone nome="voltar" className="h-4 w-4" />
      {children}
    </Link>
  );
}
