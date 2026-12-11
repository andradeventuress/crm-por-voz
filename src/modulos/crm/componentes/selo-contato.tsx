import { textoDiasSemContato, type NivelContato } from "../dominio";

const ESTILO: Record<NivelContato, string> = {
  em_dia: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  atencao: "bg-amber-50 text-amber-800 ring-amber-200",
  sumido: "bg-red-50 text-red-800 ring-red-200",
  sem_contato: "bg-stone-100 text-stone-600 ring-stone-200",
};

const DICA: Record<NivelContato, string> = {
  em_dia: "Contato em dia",
  atencao: "Pede atenção",
  sumido: "Cliente sumido",
  sem_contato: "Ainda sem atendimento",
};

export function SeloContato({ dias, nivel }: { dias: number | null; nivel: NivelContato }) {
  return (
    <span
      title={DICA[nivel]}
      className={`inline-flex shrink-0 flex-col items-end rounded-xl px-2.5 py-1 text-right ring-1 ${ESTILO[nivel]}`}
    >
      <span className="text-sm font-semibold leading-tight">{textoDiasSemContato(dias)}</span>
      {dias !== null && dias > 1 && <span className="text-[11px] leading-tight opacity-80">sem contato</span>}
    </span>
  );
}
