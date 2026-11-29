import { describe, expect, it } from "vitest";
import type { Recorrencia } from "../types/recorrencia";
import {
  dataNoMes,
  lancamentosPendentes,
  recorrenciaDaTransacao,
} from "./recorrencias";

function recorrencia(dados: Partial<Recorrencia> = {}): Recorrencia {
  return {
    id: "r1",
    descricao: "Salário",
    valor: 5000,
    tipo: "receita",
    categoria: "Salário",
    dia: 5,
    inicio: "2026-09",
    ativa: true,
    mesesLancados: ["2026-09"],
    ...dados,
  };
}

// Só o que importa comparar (o id de cada lançamento é sorteado)
const datas = (r: Recorrencia, hoje: string) =>
  lancamentosPendentes(r, hoje).map((t) => t.data);

describe("dataNoMes", () => {
  it("usa o dia escolhido", () => {
    expect(dataNoMes("2026-11", 5)).toBe("2026-11-05");
  });

  it("dia que não existe no mês vira o último dia", () => {
    expect(dataNoMes("2026-11", 31)).toBe("2026-11-30");
    expect(dataNoMes("2026-02", 30)).toBe("2026-02-28");
    expect(dataNoMes("2028-02", 30)).toBe("2028-02-29"); // ano bissexto
  });
});

describe("lancamentosPendentes", () => {
  it("lança os meses que faltam até hoje", () => {
    expect(datas(recorrencia(), "2026-11-29")).toEqual([
      "2026-10-05",
      "2026-11-05",
    ]);
  });

  it("só lança quando a data chega", () => {
    // Dia 4 de novembro: o salário do dia 5 ainda não entrou
    expect(datas(recorrencia(), "2026-11-04")).toEqual(["2026-10-05"]);
    expect(datas(recorrencia(), "2026-11-05")).toEqual([
      "2026-10-05",
      "2026-11-05",
    ]);
  });

  it("não lança de novo um mês já lançado (mesmo que tenha sido apagado)", () => {
    const r = recorrencia({ mesesLancados: ["2026-09", "2026-10", "2026-11"] });

    expect(lancamentosPendentes(r, "2026-11-29")).toEqual([]);
  });

  it("pausada não lança nada", () => {
    expect(datas(recorrencia({ ativa: false }), "2026-11-29")).toEqual([]);
  });

  it("começa a partir do mês de início", () => {
    const r = recorrencia({ inicio: "2026-11", mesesLancados: [] });

    expect(datas(r, "2026-11-29")).toEqual(["2026-11-05"]);
    expect(datas(r, "2026-10-29")).toEqual([]);
  });

  it("atravessa a virada do ano", () => {
    const r = recorrencia({ dia: 10, inicio: "2026-12", mesesLancados: [] });

    expect(datas(r, "2027-02-15")).toEqual([
      "2026-12-10",
      "2027-01-10",
      "2027-02-10",
    ]);
  });

  it("o lançamento copia a recorrência e guarda de onde veio", () => {
    const [lancamento] = lancamentosPendentes(
      recorrencia({ mesesLancados: [], inicio: "2026-11" }),
      "2026-11-29",
    );

    expect(lancamento).toMatchObject({
      descricao: "Salário",
      valor: 5000,
      tipo: "receita",
      categoria: "Salário",
      data: "2026-11-05",
      recorrenciaId: "r1",
    });
    expect(lancamento.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("recorrenciaDaTransacao", () => {
  it("usa o dia e o mês da transação, e já conta esse mês como lançado", () => {
    const r = recorrenciaDaTransacao({
      id: "t1",
      descricao: "Netflix",
      valor: 55.9,
      tipo: "despesa",
      categoria: "Lazer",
      data: "2026-11-17",
    });

    expect(r).toMatchObject({
      descricao: "Netflix",
      valor: 55.9,
      tipo: "despesa",
      categoria: "Lazer",
      dia: 17,
      inicio: "2026-11",
      ativa: true,
      mesesLancados: ["2026-11"],
    });
    // Logo depois de criar, não há nada pendente (a transação é o mês atual)
    expect(lancamentosPendentes(r, "2026-11-29")).toEqual([]);
  });
});
