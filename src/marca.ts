// Identidade visual do app. Cada plataforma sua pode ter a própria marca:
// troque estes valores (ou defina as variáveis NEXT_PUBLIC_MARCA_* no
// deploy de cada plataforma) e nome, cores, ícone e tela inicial mudam juntos.

export type Marca = {
  /** Nome completo, aparece na tela de instalação e no título. */
  nome: string;
  /** Nome curto, aparece embaixo do ícone na tela inicial (máx. ~12 letras). */
  nomeCurto: string;
  descricao: string;
  /** Letras do ícone gerado automaticamente (1 a 2). */
  sigla: string;
  /** Cor principal (botões, barra do celular, fundo do ícone). */
  corPrincipal: string;
  /** Cor de fundo da tela de abertura do app. */
  corFundo: string;
};

export const marca: Marca = {
  nome: process.env.NEXT_PUBLIC_MARCA_NOME ?? "CRM por voz",
  nomeCurto: process.env.NEXT_PUBLIC_MARCA_NOME_CURTO ?? "CRM Voz",
  descricao:
    process.env.NEXT_PUBLIC_MARCA_DESCRICAO ??
    "Grave o atendimento em áudio e o perfil do cliente se organiza sozinho.",
  sigla: process.env.NEXT_PUBLIC_MARCA_SIGLA ?? "CV",
  corPrincipal: process.env.NEXT_PUBLIC_MARCA_COR ?? "#047857",
  corFundo: process.env.NEXT_PUBLIC_MARCA_COR_FUNDO ?? "#fafaf9",
};
