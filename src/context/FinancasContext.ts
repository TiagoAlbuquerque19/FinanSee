import { createContext } from "react";
import type { Transacao } from "../types/transacao";
import type { Meta } from "../types/meta";
import type { Lembrete } from "../types/lembrete";
import type { Recorrencia } from "../types/recorrencia";
import type {
  ConfiguracaoCdi,
  Investimento,
  MovimentoInvestimento,
  Tributacao,
} from "../types/investimento";

// Tudo o que as telas do FinanSee podem ler e fazer com os dados.
// As ações devolvem Promise<boolean>: elas conversam com o banco e levam
// um tempinho para terminar.
export interface FinancasContextValor {
  transacoes: Transacao[];
  transacoesDoMes: Transacao[];
  todasCategoriasDespesa: string[];
  categoriasPersonalizadas: string[];
  mesSelecionado: string;
  setMesSelecionado: (mes: string) => void;
  adicionarTransacao: (transacao: Transacao) => Promise<boolean>;
  editarTransacao: (transacao: Transacao) => Promise<boolean>;
  // Troca uma transação (ex.: despesa "Outros") por um aporte no cofrinho
  converterEmInvestimento: (
    transacaoId: string,
    movimento: MovimentoInvestimento,
  ) => Promise<boolean>;
  excluirTransacao: (id: string) => Promise<boolean>;
  criarCategoria: (nome: string) => Promise<boolean>;
  excluirCategoria: (nome: string) => Promise<boolean>;
  metas: Meta[];
  criarMeta: (meta: Meta) => Promise<boolean>;
  excluirMeta: (id: string) => Promise<boolean>;
  // valor positivo guarda dinheiro na meta; negativo retira
  movimentarMeta: (id: string, valor: number) => Promise<boolean>;
  lembretes: Lembrete[];
  criarLembrete: (lembrete: Lembrete) => Promise<boolean>;
  excluirLembrete: (id: string) => Promise<boolean>;
  // Marca (ou desmarca) o pagamento de um lembrete num mês "AAAA-MM"
  alternarPagamento: (id: string, mes: string) => Promise<boolean>;
  // true se o SQL dos investimentos ainda não foi rodado no Supabase
  faltaMigracaoInvestimentos: boolean;
  investimentos: Investimento[];
  movimentosInvestimento: MovimentoInvestimento[];
  cdi: ConfiguracaoCdi;
  criarInvestimento: (investimento: Investimento) => Promise<boolean>;
  alterarPercentualCdi: (id: string, percentual: number) => Promise<boolean>;
  alterarTributacao: (id: string, tributacao: Tributacao) => Promise<boolean>;
  excluirInvestimento: (id: string) => Promise<boolean>;
  adicionarMovimento: (movimento: MovimentoInvestimento) => Promise<boolean>;
  excluirMovimento: (id: string) => Promise<boolean>;
  salvarCdi: (cdiAnual: number) => Promise<boolean>;
  // Quanto já tinha na conta antes de começar a usar o FinanSee
  saldoInicial: number;
  salvarSaldoInicial: (valor: number) => Promise<boolean>;
  // Quantos itens antigos (salvos só neste navegador) ainda dá para importar
  quantidadeDadosLocais: number;
  importarDadosLocais: () => Promise<boolean>;
  descartarDadosLocais: () => void;
  // Transações que se repetem todo mês (salário, aluguel, assinaturas)
  recorrencias: Recorrencia[];
  // true se o SQL das recorrências (migração 005) ainda não foi rodado
  faltaMigracaoRecorrencias: boolean;
  // Salva a transação e passa a repeti-la todo mês, no mesmo dia
  criarRecorrencia: (primeira: Transacao) => Promise<boolean>;
  // Muda o valor dos próximos lançamentos (os já lançados não mudam)
  alterarValorRecorrencia: (id: string, valor: number) => Promise<boolean>;
  // Pausa ou retoma
  alternarRecorrencia: (id: string) => Promise<boolean>;
  // Para de repetir; as transações já lançadas continuam
  excluirRecorrencia: (id: string) => Promise<boolean>;
}

// Começa como null: só passa a ter valor dentro do FinancasProvider
export const FinancasContext = createContext<FinancasContextValor | null>(null);
