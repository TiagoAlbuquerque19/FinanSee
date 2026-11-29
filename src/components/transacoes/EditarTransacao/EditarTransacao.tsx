import { useEffect, useRef } from "react";
import type { Transacao } from "../../../types/transacao";
import type { MovimentoInvestimento } from "../../../types/investimento";
import { useFinancas } from "../../../hooks/useFinancas";
import TransacaoForm from "../TransacaoForm/TransacaoForm";
import { cliqueNoFundo } from "../../../utils/cliqueNoFundo";
import "./EditarTransacao.css";

interface EditarTransacaoProps {
  transacao: Transacao;
  onFechar: () => void;
}

// Janela por cima da página (o <dialog> do próprio HTML) com o formulário
// já preenchido. Esc ou "Cancelar" fecham sem salvar
function EditarTransacao({ transacao, onFechar }: EditarTransacaoProps) {
  const {
    todasCategoriasDespesa,
    editarTransacao,
    investimentos,
    converterEmInvestimento,
  } = useFinancas();

  // useRef guarda uma "referência" ao elemento <dialog> da tela, para
  // podermos chamar funções dele (showModal) depois que ele aparecer
  const janela = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // showModal() abre a janela com o fundo escurecido e prende o foco nela
    janela.current?.showModal();
  }, []);

  // Só fecha se salvou; com erro, a janela fica aberta com o que foi digitado
  async function salvar(transacaoEditada: Transacao) {
    const salvou = await editarTransacao(transacaoEditada);

    if (salvou) {
      onFechar();
    }

    return salvou;
  }

  // Trocou o tipo para "Investimento": a transação vira aporte no cofrinho
  async function converter(movimento: MovimentoInvestimento) {
    const salvou = await converterEmInvestimento(transacao.id, movimento);

    if (salvou) {
      onFechar();
    }

    return salvou;
  }

  return (
    <dialog
      ref={janela}
      className="editar-transacao"
      // "close" acontece quando aperta Esc
      onClose={onFechar}
      // Clicar no fundo escuro (fora do formulário) também fecha
      onClick={(evento) => {
        if (cliqueNoFundo(evento, janela.current)) {
          onFechar();
        }
      }}
    >
      <TransacaoForm
        categoriasDespesa={todasCategoriasDespesa}
        transacaoInicial={transacao}
        onAdicionar={salvar}
        onCancelar={onFechar}
        investimentos={investimentos}
        onInvestir={converter}
      />
    </dialog>
  );
}

export default EditarTransacao;
