import { describe, expect, it } from "vitest";
import { lerValor } from "./lerValor";

describe("lerValor", () => {
  it("entende os jeitos comuns de digitar valores", () => {
    expect(lerValor("1.500,00")).toBe(1500);
    expect(lerValor("1500,00")).toBe(1500);
    expect(lerValor("1500.50")).toBe(1500.5);
    expect(lerValor("1500")).toBe(1500);
    expect(lerValor("R$ 1.234.567,89")).toBe(1234567.89);
    expect(lerValor(" 55,9 ")).toBe(55.9);
  });

  it("devolve null quando não é um número", () => {
    expect(lerValor("")).toBeNull();
    expect(lerValor("   ")).toBeNull();
    expect(lerValor("abc")).toBeNull();
    expect(lerValor("1,2,3")).toBeNull();
    expect(lerValor("12a")).toBeNull();
  });
});
