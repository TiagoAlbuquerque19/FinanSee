// Lê um valor em reais digitado do jeito que a pessoa quiser:
// "1.500,00", "1500,00", "1500.50", "1500" ou "R$ 1.500,00".
// Devolve null se não for um número.
export function lerValor(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, "").replace(/\s/g, "");

  if (limpo === "") {
    return null;
  }

  // Com vírgula, o padrão é brasileiro: o ponto separa milhar
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo;

  // Number("") é 0 e Number("1,2,3") é NaN: só aceitamos número de verdade
  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) {
    return null;
  }

  return Number(normalizado);
}
