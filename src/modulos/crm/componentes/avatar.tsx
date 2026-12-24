function iniciais(nome: string): string {
  const partes = nome
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const letras = partes.length > 1 ? [partes[0], partes[partes.length - 1]] : partes;
  return (
    letras
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export function Avatar({ nome, grande = false }: { nome: string; grande?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-marca/10 font-semibold text-marca ${
        grande ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm"
      }`}
    >
      {iniciais(nome)}
    </span>
  );
}
