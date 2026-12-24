import { textoDiasSemContato, type NivelContato } from "../dominio";

const ESTILO: Record<NivelContato, string> = {
  em_dia: "bg-emerald-50 text-emerald-800",
  atencao: "bg-amber-50 text-amber-900",
  sumido: "bg-red-50 text-red-800",
  sem_contato: "bg-stone-100 text-stone-700",
};

/** Há quanto tempo foi o último atendimento. */
export function SeloContato({ dias, nivel }: { dias: number | null; nivel: NivelContato }) {
  const texto = dias !== null && dias > 1 ? `há ${dias} dias` : textoDiasSemContato(dias);
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${ESTILO[nivel]}`}>
      <span className="sr-only">Último atendimento: </span>
      {texto}
    </span>
  );
}
