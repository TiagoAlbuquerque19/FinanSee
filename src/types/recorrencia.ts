import type { TipoTransacao } from "./transacao";

// Um "molde" de transação que se repete todo mês (salário, aluguel...)
export interface Recorrencia {
  id: string;
  descricao: string;
  valor: number;
  tipo: TipoTransacao;
  categoria: string;
  dia: number; // 1 a 31; em meses mais curtos, vale o último dia
  inicio: string; // "AAAA-MM": a partir de qual mês lançar
  ativa: boolean; // false = pausada
  mesesLancados: string[]; // "AAAA-MM" já lançados (não lança de novo)
}
