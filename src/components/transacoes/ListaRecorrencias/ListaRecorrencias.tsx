import { Pause, Pencil, Play, Repeat, Trash2 } from "lucide-react";
import type { Recorrencia } from "../../../types/recorrencia";
import { useFinancas } from "../../../hooks/useFinancas";
import { useAvisos } from "../../../hooks/useAvisos";
import { formatarMoeda } from "../../../utils/formatarMoeda";
import { lerValor } from "../../../utils/lerValor";
import IconeCategoria from "../../categorias/IconeCategoria/IconeCategoria";
import "./ListaRecorrencias.css";

// Painel com as transações que se repetem todo mês
function ListaRecorrencias() {
  const {
    recorrencias,
    faltaMigracaoRecorrencias,
    alterarValorRecorrencia,
    alternarRecorrencia,
    excluirRecorrencia,
  } = useFinancas();
  const { avisar, confirmar, perguntar } = useAvisos();

  // Sem o SQL rodado no Supabase: avisa o que fazer
  if (faltaMigracaoRecorrencias) {
    return (
      <section className="painel lista-recorrencias">
        <h3>Recorrentes</h3>
        <p className="texto-vazio">
          Para lançar transações todo mês sozinho, rode o arquivo{" "}
          <code>supabase/migracoes/005_recorrencias.sql</code> no SQL Editor do
          Supabase.
        </p>
      </section>
    );
  }

  // Sem nenhuma: o painel some (o "Repetir todo mês" do formulário explica)
  if (recorrencias.length === 0) {
    return null;
  }

  async function alterarValor(recorrencia: Recorrencia) {
    const resposta = await perguntar({
      titulo: `Valor de "${recorrencia.descricao}"`,
      mensagem:
        "Vale para os próximos lançamentos. Os que já entraram não mudam.",
      rotulo: "Valor (R$)",
      exemplo: "1.500,00",
      teclado: "decimal",
      valorInicial: String(recorrencia.valor).replace(".", ","),
    });

    if (resposta === null) {
      return;
    }

    const valor = lerValor(resposta);

    if (valor === null || valor <= 0) {
      avisar("Digite um valor maior que zero, por exemplo 1500,00", "erro");
      return;
    }

    if (await alterarValorRecorrencia(recorrencia.id, valor)) {
      avisar(`Novo valor de "${recorrencia.descricao}" salvo.`, "sucesso");
    }
  }

  async function excluir(recorrencia: Recorrencia) {
    const confirmou = await confirmar({
      titulo: `Parar de repetir "${recorrencia.descricao}"?`,
      mensagem:
        "As transações que já foram lançadas continuam salvas. Só os próximos meses deixam de ser lançados.",
      textoConfirmar: "Parar de repetir",
      perigo: true,
    });

    if (confirmou) {
      excluirRecorrencia(recorrencia.id);
    }
  }

  return (
    <section className="painel lista-recorrencias">
      <h3>
        <Repeat size={16} aria-hidden="true" /> Recorrentes
      </h3>

      <ul>
        {recorrencias.map((recorrencia) => (
          <li
            key={recorrencia.id}
            className={recorrencia.ativa ? "" : "recorrencia--pausada"}
          >
            <IconeCategoria
              categoria={recorrencia.categoria}
              tipo={recorrencia.tipo}
            />

            {/* Nome em cima; valor e quando embaixo (cabe na coluna estreita) */}
            <div className="recorrencia-info">
              <strong>{recorrencia.descricao}</strong>
              <span>
                <span
                  className={`recorrencia-valor recorrencia-valor--${recorrencia.tipo}`}
                >
                  {recorrencia.tipo === "despesa" ? "− " : "+ "}
                  {formatarMoeda(recorrencia.valor)}
                </span>{" "}
                <span className="recorrencia-quando">
                  ·{" "}
                  {recorrencia.ativa
                    ? `todo dia ${recorrencia.dia}`
                    : "pausada"}
                </span>
              </span>
            </div>

            <div className="recorrencia-acoes">
              <button
                className="botao-editar"
                onClick={() => alternarRecorrencia(recorrencia.id)}
                aria-label={`${recorrencia.ativa ? "Pausar" : "Retomar"} ${recorrencia.descricao}`}
                title={
                  recorrencia.ativa
                    ? "Pausar"
                    : "Retomar (volta a lançar a partir deste mês)"
                }
              >
                {recorrencia.ativa ? (
                  <Pause size={16} aria-hidden="true" />
                ) : (
                  <Play size={16} aria-hidden="true" />
                )}
              </button>
              <button
                className="botao-editar"
                onClick={() => alterarValor(recorrencia)}
                aria-label={`Alterar valor de ${recorrencia.descricao}`}
                title="Alterar valor"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                className="botao-excluir"
                onClick={() => excluir(recorrencia)}
                aria-label={`Parar de repetir ${recorrencia.descricao}`}
                title="Parar de repetir"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ListaRecorrencias;
