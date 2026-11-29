import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { JanelaAberta } from "../../../context/AvisosProvider";
import { cliqueNoFundo } from "../../../utils/cliqueNoFundo";
import "./Janela.css";

interface JanelaProps {
  janela: JanelaAberta;
  onFechar: () => void;
}

// A janela do "tem certeza?" e do "digite um valor", no visual do app.
// Usa o <dialog> do HTML: escurece o fundo, prende o foco e fecha no Esc
function Janela({ janela, onFechar }: JanelaProps) {
  const elemento = useRef<HTMLDialogElement>(null);
  // Garante uma resposta só (Esc + clique ao mesmo tempo não respondem 2x)
  const respondida = useRef(false);
  const { opcoes } = janela;
  const idTitulo = useId();
  const idCampo = useId();

  const [texto, setTexto] = useState(
    janela.tipo === "pergunta" ? (janela.opcoes.valorInicial ?? "") : "",
  );

  useEffect(() => {
    elemento.current?.showModal();
  }, []);

  function responder(confirmou: boolean) {
    if (respondida.current) {
      return;
    }

    respondida.current = true;

    if (janela.tipo === "confirmacao") {
      janela.responder(confirmou);
    } else {
      janela.responder(confirmou ? texto : null);
    }

    elemento.current?.close();
    onFechar();
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    responder(true);
  }

  const perigo = janela.tipo === "confirmacao" && janela.opcoes.perigo;
  const textoConfirmar =
    opcoes.textoConfirmar ??
    (janela.tipo === "confirmacao" ? "Confirmar" : "Salvar");
  const textoCancelar =
    janela.tipo === "confirmacao"
      ? (janela.opcoes.textoCancelar ?? "Cancelar")
      : "Cancelar";

  return (
    <dialog
      ref={elemento}
      className="janela"
      aria-labelledby={idTitulo}
      // Esc: o navegador avisa com "cancel"; tratamos como Cancelar
      onCancel={(evento) => {
        evento.preventDefault();
        responder(false);
      }}
      // Clique no fundo escuro (fora da caixa) também cancela
      onClick={(evento) => {
        if (cliqueNoFundo(evento, elemento.current)) {
          responder(false);
        }
      }}
    >
      <form className="painel janela-caixa" onSubmit={enviar}>
        <h3 id={idTitulo}>{opcoes.titulo}</h3>

        {opcoes.mensagem && (
          <p className="janela-mensagem">{opcoes.mensagem}</p>
        )}

        {janela.tipo === "pergunta" && (
          <label className="campo" htmlFor={idCampo}>
            <span>{janela.opcoes.rotulo}</span>
            <input
              id={idCampo}
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
              placeholder={janela.opcoes.exemplo}
              inputMode={janela.opcoes.teclado ?? "text"}
              autoComplete="off"
              // Já abre com o cursor no campo
              autoFocus
            />
          </label>
        )}

        <div className="janela-botoes">
          <button
            type="button"
            className="botao-secundario"
            onClick={() => responder(false)}
            // Para excluir, o foco começa no Cancelar: um Enter sem querer
            // não apaga nada
            autoFocus={Boolean(perigo)}
          >
            {textoCancelar}
          </button>
          <button
            type="submit"
            className={perigo ? "botao-perigo" : ""}
            // Nas outras confirmações, o foco começa no botão principal
            autoFocus={janela.tipo === "confirmacao" && !perigo}
          >
            {textoConfirmar}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default Janela;
