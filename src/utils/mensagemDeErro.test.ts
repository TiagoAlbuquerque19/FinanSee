import { describe, expect, it } from "vitest";
import {
  MENSAGEM_SEM_CONEXAO,
  ehErroDeConexao,
  mensagemDeErro,
} from "./mensagemDeErro";

describe("mensagemDeErro", () => {
  it("reconhece a falta de conexão em cada navegador", () => {
    for (const texto of [
      "Load failed", // Safari
      "Failed to fetch", // Chrome
      "NetworkError when attempting to fetch resource.", // Firefox
    ]) {
      expect(ehErroDeConexao(new TypeError(texto))).toBe(true);
      expect(mensagemDeErro(new TypeError(texto))).toBe(MENSAGEM_SEM_CONEXAO);
    }
  });

  it("aceita objetos com message (como os erros do Supabase)", () => {
    expect(mensagemDeErro({ message: "Load failed" })).toBe(
      MENSAGEM_SEM_CONEXAO,
    );
  });

  it("sessão expirada vira uma instrução clara", () => {
    expect(mensagemDeErro(new Error("JWT expired"))).toBe(
      "Sua sessão expirou. Saia e entre de novo.",
    );
  });

  it("erro desconhecido mantém o texto original", () => {
    expect(ehErroDeConexao(new Error("duplicate key"))).toBe(false);
    expect(mensagemDeErro(new Error("duplicate key"))).toBe(
      "Algo deu errado: duplicate key",
    );
    expect(mensagemDeErro("texto solto")).toBe("Algo deu errado: texto solto");
  });
});
