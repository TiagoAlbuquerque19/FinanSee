// Transforma um erro técnico numa frase que qualquer pessoa entende.
// Ex.: o Safari diz só "Load failed" quando não consegue falar com o
// servidor (internet caiu ou o Supabase está fora do ar/pausado).

export const MENSAGEM_SEM_CONEXAO =
  "Não foi possível conectar ao servidor. Verifique sua internet e tente de novo em instantes.";

// Cada navegador descreve a falta de conexão de um jeito
const errosDeConexao = [
  "load failed", // Safari (iPhone)
  "failed to fetch", // Chrome, Edge
  "networkerror", // Firefox
  "network request failed",
  "fetch failed", // Node
];

// Pega o texto de qualquer coisa que tenha sido "lançada" como erro
function textoDoErro(erro: unknown): string {
  if (erro instanceof Error) {
    return erro.message;
  }

  if (typeof erro === "object" && erro !== null && "message" in erro) {
    return String(erro.message);
  }

  return String(erro);
}

export function ehErroDeConexao(erro: unknown): boolean {
  const texto = textoDoErro(erro).toLowerCase();

  return errosDeConexao.some((trecho) => texto.includes(trecho));
}

export function mensagemDeErro(erro: unknown): string {
  if (ehErroDeConexao(erro)) {
    return MENSAGEM_SEM_CONEXAO;
  }

  const texto = textoDoErro(erro);

  if (texto.includes("JWT expired")) {
    return "Sua sessão expirou. Saia e entre de novo.";
  }

  // Erro desconhecido: mostramos o original, que ajuda a descobrir a causa
  return `Algo deu errado: ${texto}`;
}
