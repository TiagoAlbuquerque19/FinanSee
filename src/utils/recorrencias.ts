import type { Recorrencia } from "../types/recorrencia";
import type { Transacao } from "../types/transacao";
import { doisDigitos, mudarMes } from "./datas";

// O dia do lançamento naquele mês. Dia 31 em novembro vira dia 30,
// e dia 30 em fevereiro vira 28 (ou 29).
export function dataNoMes(mes: string, dia: number): string {
  const [ano, numeroMes] = mes.split("-").map(Number);
  // new Date(ano, mes, 0) = "dia zero" do mês seguinte = último dia deste mês
  const ultimoDia = new Date(ano, numeroMes, 0).getDate();

  return `${mes}-${doisDigitos(Math.min(dia, ultimoDia))}`;
}

// Quais transações da recorrência ainda precisam ser lançadas até hoje.
// Regras:
// - só recorrências ativas (pausada não lança)
// - do mês de início até o mês de hoje
// - só quando a data já chegou (o salário do dia 5 entra no dia 5)
// - nunca um mês que já foi lançado (mesmo que a pessoa tenha apagado)
export function lancamentosPendentes(
  recorrencia: Recorrencia,
  hoje: string, // "AAAA-MM-DD"
): Transacao[] {
  if (!recorrencia.ativa) {
    return [];
  }

  const pendentes: Transacao[] = [];
  const mesDeHoje = hoje.slice(0, 7);
  let mes = recorrencia.inicio;

  // Textos "AAAA-MM" podem ser comparados direto: "2026-10" < "2026-11"
  while (mes <= mesDeHoje) {
    const data = dataNoMes(mes, recorrencia.dia);

    if (data <= hoje && !recorrencia.mesesLancados.includes(mes)) {
      pendentes.push({
        id: crypto.randomUUID(),
        descricao: recorrencia.descricao,
        valor: recorrencia.valor,
        tipo: recorrencia.tipo,
        categoria: recorrencia.categoria,
        data,
        recorrenciaId: recorrencia.id,
      });
    }

    mes = mudarMes(mes, 1);
  }

  return pendentes;
}

// Monta a recorrência a partir da primeira transação dela
// (quando a pessoa marca "Repetir todo mês" no formulário)
export function recorrenciaDaTransacao(transacao: Transacao): Recorrencia {
  const mes = transacao.data.slice(0, 7);

  return {
    id: crypto.randomUUID(),
    descricao: transacao.descricao,
    valor: transacao.valor,
    tipo: transacao.tipo,
    categoria: transacao.categoria,
    dia: Number(transacao.data.slice(8, 10)),
    inicio: mes,
    ativa: true,
    // O mês da própria transação já está lançado (é ela)
    mesesLancados: [mes],
  };
}
