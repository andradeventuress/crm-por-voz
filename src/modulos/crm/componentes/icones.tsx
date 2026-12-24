// Ícones de linha do app (24×24, herdam a cor do texto). Sempre decorativos:
// o texto ao lado, ou o aria-label do botão, é que diz o que faz.
const DESENHOS = {
  hoje: "M8 3v3M16 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 14.5l2 2 4-4",
  clientes:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.200 2.400 3.500 5.200",
  ajustes:
    "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  microfone:
    "M12 15a3.500 3.500 0 0 0 3.500-3.500v-5a3.500 3.500 0 1 0-7 0v5A3.500 3.500 0 0 0 12 15ZM5 11.500a7 7 0 0 0 14 0M12 18.500V22",
  mais: "M12 5v14M5 12h14",
  voltar: "M15 5l-7 7 7 7",
  avancar: "M9 5l7 7-7 7",
  editar: "M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4",
  enviar: "M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z",
  brilho:
    "M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900L12 3ZM19 16v4M17 18h4",
  copiar:
    "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1ZM16 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3",
  check: "M5 12.500l4.500 4.500L19 7.500",
  alerta: "M12 4 2.500 20h19L12 4ZM12 10v4.500M12 17.200v.100",
} as const;

export type NomeIcone = keyof typeof DESENHOS;

export function Icone({ nome, className = "h-5 w-5" }: { nome: NomeIcone; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      <path d={DESENHOS[nome]} />
    </svg>
  );
}
