import type { MouseEvent } from "react";

function dentro(retangulo: DOMRect, x: number, y: number) {
  return (
    x >= retangulo.left &&
    x <= retangulo.right &&
    y >= retangulo.top &&
    y <= retangulo.bottom
  );
}

// Diz se um clique numa janela (<dialog>) foi no fundo escurecido, para
// fechá-la. Com a janela aberta, o navegador trava o resto da página, então
// um clique num aviso (toast) também "cai" no fundo. Por isso conferimos as
// coordenadas: clique em cima de um aviso NÃO conta como clique no fundo
// (senão a pessoa perderia o que digitou só por fechar o aviso).
export function cliqueNoFundo(
  evento: MouseEvent<HTMLDialogElement>,
  janela: HTMLDialogElement | null,
): boolean {
  if (!janela || evento.target !== janela) {
    return false;
  }

  const { clientX: x, clientY: y } = evento;

  // Teclado (Enter/Espaço num botão) gera um "clique" sem posição
  if (x === 0 && y === 0) {
    return false;
  }

  if (dentro(janela.getBoundingClientRect(), x, y)) {
    return false;
  }

  for (const aviso of document.querySelectorAll(".aviso")) {
    if (dentro(aviso.getBoundingClientRect(), x, y)) {
      return false;
    }
  }

  return true;
}
