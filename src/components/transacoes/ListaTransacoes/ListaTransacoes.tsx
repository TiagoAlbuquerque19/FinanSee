import type { Transacao } from "../../../types/transacao";
import type { MovimentoInvestimento } from "../../../types/investimento";
import { formatarMoeda } from "../../../utils/formatarMoeda";
import { formatarData } from "../../../utils/datas";
import { useState } from "react";
import { Pencil, PiggyBank, Repeat, Trash2 } from "lucide-react";
import EditarTransacao from "../EditarTransacao/EditarTransacao";
import IconeCategoria from "../../categorias/IconeCategoria/IconeCategoria";
import { useFinancas } from "../../../hooks/useFinancas";
import { useAvisos } from "../../../hooks/useAvisos";
import "./ListaTransacoes.css";

interface ListaTransacoesProps {
  transacoes: Transacao[];
  onExcluir: (id: string) => void;
  // O "?" deixa a prop opcional: se não vier, mostra todas
  limite?: number;
  // Opcional: dinheiro guardado/retirado dos cofrinhos, mostrado junto
  movimentos?: MovimentoInvestimento[];
  // Mostrar também quando o saldo de um cofrinho foi atualizado
  mostrarSaldos?: boolean;
}

// A lista mistura dois tipos de item. O campo "origem" diz qual é qual,
// e o TypeScript entende qual dos dois formatos cada item tem
type Item =
  | {
      origem: "transacao";
      data: string;
      criadoEm?: string;
      transacao: Transacao;
    }
  | {
      origem: "cofrinho";
      data: string;
      criadoEm?: string;
      movimento: MovimentoInvestimento;
    };

function ListaTransacoes({
  transacoes,
  onExcluir,
  limite,
  movimentos = [],
  mostrarSaldos = false,
}: ListaTransacoesProps) {
  const { confirmar } = useAvisos();
  const { investimentos, excluirMovimento } = useFinancas();

  // A transação que está sendo editada (null = nenhuma janela aberta)
  const [emEdicao, setEmEdicao] = useState<Transacao | null>(null);

  // O "saldo conferido" não é dinheiro entrando ou saindo: só aparece
  // quando pedido (na página de Transações), e nunca entra nos totais
  const movimentosVisiveis = movimentos.filter(
    (movimento) => mostrarSaldos || movimento.tipo !== "saldo",
  );

  const itens: Item[] = [
    ...transacoes.map((transacao) => ({
      origem: "transacao" as const,
      data: transacao.data,
      criadoEm: transacao.criadoEm,
      transacao,
    })),
    ...movimentosVisiveis.map((movimento) => ({
      origem: "cofrinho" as const,
      data: movimento.data,
      criadoEm: movimento.criadoEm,
      movimento,
    })),
  ];

  if (itens.length === 0) {
    return <p className="texto-vazio">Nenhuma transação encontrada.</p>;
  }

  // Mais recentes primeiro. No mesmo dia, vale a hora em que foi lançado:
  // assim o que você guardou depois do salário aparece logo acima dele.
  // Recém-criado ainda não tem hora do banco, então conta como o mais novo
  itens.sort((a, b) => {
    const porData = b.data.localeCompare(a.data);

    if (porData !== 0) {
      return porData;
    }

    return (b.criadoEm ?? "9999").localeCompare(a.criadoEm ?? "9999");
  });

  // Com limite, mostra só as primeiras (as mais recentes)
  const itensVisiveis = limite === undefined ? itens : itens.slice(0, limite);

  function nomeDoCofrinho(id: string): string {
    return investimentos.find((item) => item.id === id)?.nome ?? "cofrinho";
  }

  return (
    <>
      <ul className="lista-transacoes">
        {itensVisiveis.map((item) => {
          if (item.origem === "cofrinho") {
            const { movimento } = item;
            const nome = nomeDoCofrinho(movimento.investimentoId);
            const titulos = {
              aporte: `Guardou em ${nome}`,
              resgate: `Retirou de ${nome}`,
              saldo: `Saldo de ${nome} atualizado`,
            };
            const titulo = titulos[movimento.tipo];
            const setas = { aporte: "→ ", resgate: "← ", saldo: "" };

            return (
              <li key={movimento.id} className="transacao">
                <span className="icone-categoria icone-categoria--investimento">
                  <PiggyBank size={18} aria-hidden="true" />
                </span>

                <div className="transacao-info">
                  <strong>{titulo}</strong>
                  <span>Investimento · {formatarData(movimento.data)}</span>
                </div>

                {/* Não é despesa nem receita: aparece na cor normal.
                    O saldo atualizado fica mais apagado: é só informação */}
                <span
                  className={`transacao-valor${movimento.tipo === "saldo" ? " transacao-valor--saldo" : ""}`}
                  title={
                    movimento.tipo === "saldo"
                      ? "Quanto havia no cofrinho nesse dia (não entra no total)"
                      : undefined
                  }
                >
                  {setas[movimento.tipo]}
                  {formatarMoeda(movimento.valor)}
                </span>

                {/* Investimento não é editado aqui; o espaço mantém o alinhamento */}
                <span className="transacao-espaco-botao" aria-hidden="true" />

                <button
                  className="botao-excluir"
                  onClick={async () => {
                    const confirmou = await confirmar({
                      titulo: `Apagar "${titulo}"?`,
                      mensagem:
                        "O registro sai do histórico do cofrinho e do saldo disponível.",
                      textoConfirmar: "Apagar",
                      perigo: true,
                    });

                    if (confirmou) {
                      excluirMovimento(movimento.id);
                    }
                  }}
                  aria-label={`Excluir ${titulo}`}
                  title="Excluir"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            );
          }

          const { transacao } = item;

          return (
            <li key={transacao.id} className="transacao">
              <IconeCategoria
                categoria={transacao.categoria}
                tipo={transacao.tipo}
              />

              <div className="transacao-info">
                <strong>{transacao.descricao}</strong>
                <span>
                  {transacao.categoria} · {formatarData(transacao.data)}
                  {/* Lançada sozinha por uma recorrência */}
                  {transacao.recorrenciaId && (
                    <Repeat
                      size={12}
                      className="transacao-recorrente"
                      aria-label="Recorrente"
                    />
                  )}
                </span>
              </div>

              <span
                className={`transacao-valor transacao-valor--${transacao.tipo}`}
              >
                {transacao.tipo === "despesa" ? "− " : "+ "}
                {formatarMoeda(transacao.valor)}
              </span>

              <button
                className="botao-editar"
                onClick={() => setEmEdicao(transacao)}
                aria-label={`Editar ${transacao.descricao}`}
                title="Editar"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>

              <button
                className="botao-excluir"
                onClick={() => onExcluir(transacao.id)}
                aria-label={`Excluir ${transacao.descricao}`}
                title="Excluir"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      {/* A janela de edição só existe enquanto alguma transação é editada */}
      {emEdicao && (
        <EditarTransacao
          transacao={emEdicao}
          onFechar={() => setEmEdicao(null)}
        />
      )}
    </>
  );
}

export default ListaTransacoes;
