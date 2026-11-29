import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FinancasContext } from "./FinancasContext";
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
import { categoriasDespesa } from "../data/categorias";
import { hoje, mesAtual } from "../utils/datas";
import { formatarMoeda } from "../utils/formatarMoeda";
import {
  lancamentosPendentes,
  recorrenciaDaTransacao,
} from "../utils/recorrencias";
import * as banco from "../services/banco";
import {
  apagarDadosLocais,
  contarDadosLocais,
  lerDadosLocais,
} from "../utils/dadosLocais";
import { ehErroDeConexao, mensagemDeErro } from "../utils/mensagemDeErro";
import { useAvisos } from "../hooks/useAvisos";
import TelaCarregando from "../components/auth/TelaCarregando/TelaCarregando";

interface FinancasProviderProps {
  children: ReactNode;
}

// Guarda os dados do usuário logado e conversa com o banco (Supabase)
function FinancasProvider({ children }: FinancasProviderProps) {
  const { avisar } = useAvisos();

  // Mostra um aviso quando o banco recusa ou a internet cai
  function avisarErro(erro: unknown) {
    avisar(
      ehErroDeConexao(erro)
        ? "Não foi possível salvar: sem conexão com o servidor. Verifique sua internet e tente de novo."
        : `Não foi possível salvar. ${mensagemDeErro(erro)}`,
      "erro",
    );
  }

  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [categoriasPersonalizadas, setCategoriasPersonalizadas] = useState<
    string[]
  >([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [lembretes, setLembretes] = useState<Lembrete[]>([]);
  const [investimentos, setInvestimentos] = useState<Investimento[]>([]);
  const [movimentosInvestimento, setMovimentosInvestimento] = useState<
    MovimentoInvestimento[]
  >([]);
  const [cdi, setCdi] = useState<ConfiguracaoCdi>({
    cdiAnual: null,
    atualizadoEm: null,
  });
  const [saldoInicial, setSaldoInicial] = useState(0);
  const [faltaMigracaoInvestimentos, setFaltaMigracaoInvestimentos] =
    useState(false);
  const [recorrencias, setRecorrencias] = useState<Recorrencia[]>([]);
  const [faltaMigracaoRecorrencias, setFaltaMigracaoRecorrencias] =
    useState(false);
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual());

  const [carregando, setCarregando] = useState(true);
  const [erroAoCarregar, setErroAoCarregar] = useState<string | null>(null);

  // Dados da época em que tudo ficava só no navegador (antes do login)
  const [quantidadeDadosLocais, setQuantidadeDadosLocais] = useState(() =>
    contarDadosLocais(lerDadosLocais()),
  );

  function recarregarDoBanco() {
    return banco.buscarDados().then((dados) => {
      setTransacoes(dados.transacoes);
      setCategoriasPersonalizadas(dados.categorias);
      setMetas(dados.metas);
      setLembretes(dados.lembretes);
      setInvestimentos(dados.investimentos);
      setMovimentosInvestimento(dados.movimentos);
      setCdi(dados.cdi);
      setSaldoInicial(dados.saldoInicial);
      setFaltaMigracaoInvestimentos(dados.faltaMigracaoInvestimentos);
      setRecorrencias(dados.recorrencias);
      setFaltaMigracaoRecorrencias(dados.faltaMigracaoRecorrencias);
      return dados;
    });
  }

  // Lança as transações recorrentes que já chegaram e ainda não entraram.
  // Cada mês: salva a transação e, logo depois, marca o mês como lançado.
  // Se a internet cair no meio, o que já foi salvo fica marcado e o resto
  // é lançado da próxima vez que o app abrir.
  async function lancarRecorrencias(lista: Recorrencia[]) {
    const lancadas: Transacao[] = [];

    for (const recorrencia of lista) {
      const meses = [...recorrencia.mesesLancados];

      for (const transacao of lancamentosPendentes(recorrencia, hoje())) {
        try {
          await banco.inserirTransacao(transacao);
          meses.push(transacao.data.slice(0, 7));
          await banco.atualizarRecorrencia(recorrencia.id, {
            mesesLancados: meses,
          });
        } catch (erro) {
          avisarErro(erro);
          return;
        }

        lancadas.push(transacao);
        setTransacoes((atuais) => [transacao, ...atuais]);
        setRecorrencias((atuais) =>
          atuais.map((item) =>
            item.id === recorrencia.id
              ? { ...item, mesesLancados: [...meses] }
              : item,
          ),
        );
      }
    }

    if (lancadas.length === 1) {
      const [transacao] = lancadas;
      avisar(
        `Lançado automaticamente: ${transacao.descricao} (${formatarMoeda(transacao.valor)}).`,
        "sucesso",
      );
    } else if (lancadas.length > 1) {
      avisar(
        `${lancadas.length} transações recorrentes foram lançadas automaticamente.`,
        "sucesso",
      );
    }
  }

  // useRef guarda um valor que sobrevive às renderizações. Em modo de
  // desenvolvimento o React roda o useEffect duas vezes de propósito;
  // sem esta trava, as recorrências seriam lançadas em dobro
  const jaCarregou = useRef(false);

  // Ao abrir, busca todos os dados do usuário no banco (uma vez só: [])
  // e depois lança as recorrências pendentes
  useEffect(() => {
    if (jaCarregou.current) {
      return;
    }

    jaCarregou.current = true;

    recarregarDoBanco()
      .then((dados) => {
        setCarregando(false);
        return lancarRecorrencias(dados.recorrencias);
      })
      .catch((erro: unknown) => {
        setErroAoCarregar(mensagemDeErro(erro));
        setCarregando(false);
      });
    // Roda só uma vez, ao abrir: as funções acima não precisam disparar de novo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function importarDadosLocais() {
    try {
      await banco.importarDados(lerDadosLocais());
      await recarregarDoBanco();
      // Depois de importar, apaga do navegador para não oferecer de novo
      apagarDadosLocais();
      setQuantidadeDadosLocais(0);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  function descartarDadosLocais() {
    apagarDadosLocais();
    setQuantidadeDadosLocais(0);
  }

  // Só as transações do mês escolhido. "2026-10-05".slice(0, 7) é "2026-10"
  const transacoesDoMes = transacoes.filter(
    (transacao) => transacao.data.slice(0, 7) === mesSelecionado,
  );

  // As categorias criadas pelo usuário entram junto com as de despesa
  const todasCategoriasDespesa = [
    ...categoriasDespesa,
    ...categoriasPersonalizadas,
  ];

  // Todas as ações seguem o mesmo roteiro:
  // 1. salva no banco (await espera a resposta)
  // 2. se deu certo, atualiza a tela e devolve true
  // 3. se deu errado, avisa, a tela continua como estava e devolve false
  //    (assim o formulário sabe que NÃO deve apagar o que a pessoa digitou)
  //
  // Usamos set...((listaAtual) => ...) porque, durante o await, a lista
  // pode ter mudado; assim sempre partimos da versão mais nova.

  async function adicionarTransacao(novaTransacao: Transacao) {
    try {
      await banco.inserirTransacao(novaTransacao);
      setTransacoes((lista) => [novaTransacao, ...lista]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  // "Repetir todo mês": cria a recorrência e a primeira transação dela
  async function criarRecorrencia(primeira: Transacao) {
    const recorrencia = recorrenciaDaTransacao(primeira);
    const transacao = { ...primeira, recorrenciaId: recorrencia.id };

    try {
      await banco.inserirRecorrencia(recorrencia);
    } catch (erro) {
      avisarErro(erro);
      return false;
    }

    try {
      await banco.inserirTransacao(transacao);
    } catch (erro) {
      // Sem a transação, a recorrência não faz sentido: desfaz
      // (se isso também falhar, ela aparece na lista para excluir)
      await banco.apagarRecorrencia(recorrencia.id).catch(() => {});
      avisarErro(erro);
      return false;
    }

    setRecorrencias((lista) => [...lista, recorrencia]);
    setTransacoes((lista) => [transacao, ...lista]);
    return true;
  }

  async function alterarValorRecorrencia(id: string, valor: number) {
    try {
      await banco.atualizarRecorrencia(id, { valor });
      setRecorrencias((lista) =>
        lista.map((item) => (item.id === id ? { ...item, valor } : item)),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  // Pausa ou retoma. Ao retomar, volta a lançar a partir deste mês
  // (os meses em que ficou pausada não são lançados)
  async function alternarRecorrencia(id: string) {
    const recorrencia = recorrencias.find((item) => item.id === id);

    if (!recorrencia) {
      return false;
    }

    const atualizada = recorrencia.ativa
      ? { ...recorrencia, ativa: false }
      : { ...recorrencia, ativa: true, inicio: mesAtual() };

    try {
      await banco.atualizarRecorrencia(id, {
        ativa: atualizada.ativa,
        inicio: atualizada.inicio,
      });
    } catch (erro) {
      avisarErro(erro);
      return false;
    }

    setRecorrencias((lista) =>
      lista.map((item) => (item.id === id ? atualizada : item)),
    );

    if (atualizada.ativa) {
      await lancarRecorrencias([atualizada]);
    }

    return true;
  }

  async function excluirRecorrencia(id: string) {
    try {
      await banco.apagarRecorrencia(id);
      setRecorrencias((lista) => lista.filter((item) => item.id !== id));
      // As transações já lançadas continuam, só sem o vínculo
      setTransacoes((lista) =>
        lista.map((transacao) =>
          transacao.recorrenciaId === id
            ? { ...transacao, recorrenciaId: null }
            : transacao,
        ),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function editarTransacao(transacaoEditada: Transacao) {
    try {
      await banco.atualizarTransacao(transacaoEditada);
      // Troca só a transação editada; as outras continuam iguais
      setTransacoes((lista) =>
        lista.map((transacao) =>
          transacao.id === transacaoEditada.id ? transacaoEditada : transacao,
        ),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function converterEmInvestimento(
    transacaoId: string,
    movimento: MovimentoInvestimento,
  ) {
    try {
      // Primeiro cria o aporte; só se der certo apaga a transação antiga.
      // Assim, se a internet cair no meio, o valor não some
      await banco.inserirMovimento(movimento);
      setMovimentosInvestimento((lista) => [...lista, movimento]);

      await banco.apagarTransacao(transacaoId);
      setTransacoes((lista) =>
        lista.filter((transacao) => transacao.id !== transacaoId),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirTransacao(id: string) {
    try {
      await banco.apagarTransacao(id);
      setTransacoes((lista) =>
        lista.filter((transacao) => transacao.id !== id),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function criarCategoria(nome: string) {
    try {
      await banco.inserirCategoria(nome);
      setCategoriasPersonalizadas((lista) => [...lista, nome]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirCategoria(nome: string) {
    try {
      await banco.apagarCategoria(nome);
      setCategoriasPersonalizadas((lista) =>
        lista.filter((categoria) => categoria !== nome),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function criarMeta(novaMeta: Meta) {
    try {
      await banco.inserirMeta(novaMeta);
      setMetas((lista) => [...lista, novaMeta]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirMeta(id: string) {
    try {
      await banco.apagarMeta(id);
      setMetas((lista) => lista.filter((meta) => meta.id !== id));
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function movimentarMeta(id: string, valor: number) {
    const meta = metas.find((item) => item.id === id);

    if (!meta) {
      return false;
    }

    // Math.max impede que o valor guardado fique negativo
    const novoValor = Math.max(0, meta.valorGuardado + valor);

    try {
      await banco.atualizarValorGuardado(id, novoValor);
      // { ...item } copia a meta inteira; depois trocamos só o valorGuardado
      setMetas((lista) =>
        lista.map((item) =>
          item.id === id ? { ...item, valorGuardado: novoValor } : item,
        ),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function criarLembrete(novoLembrete: Lembrete) {
    try {
      await banco.inserirLembrete(novoLembrete);
      setLembretes((lista) => [...lista, novoLembrete]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirLembrete(id: string) {
    try {
      await banco.apagarLembrete(id);
      setLembretes((lista) => lista.filter((lembrete) => lembrete.id !== id));
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function alternarPagamento(id: string, mes: string) {
    const lembrete = lembretes.find((item) => item.id === id);

    if (!lembrete) {
      return false;
    }

    // Se o mês já está pago, tira da lista; se não está, adiciona
    const pagamentos = lembrete.pagamentos.includes(mes)
      ? lembrete.pagamentos.filter((mesPago) => mesPago !== mes)
      : [...lembrete.pagamentos, mes];

    try {
      await banco.atualizarPagamentos(id, pagamentos);
      setLembretes((lista) =>
        lista.map((item) => (item.id === id ? { ...item, pagamentos } : item)),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function criarInvestimento(novo: Investimento) {
    try {
      await banco.inserirInvestimento(novo);
      setInvestimentos((lista) => [...lista, novo]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function alterarPercentualCdi(id: string, percentual: number) {
    try {
      await banco.atualizarPercentualCdi(id, percentual);
      setInvestimentos((lista) =>
        lista.map((item) =>
          item.id === id ? { ...item, percentualCdi: percentual } : item,
        ),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function alterarTributacao(id: string, tributacao: Tributacao) {
    try {
      await banco.atualizarTributacao(id, tributacao);
      setInvestimentos((lista) =>
        lista.map((item) => (item.id === id ? { ...item, tributacao } : item)),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirInvestimento(id: string) {
    try {
      await banco.apagarInvestimento(id);
      setInvestimentos((lista) => lista.filter((item) => item.id !== id));
      // O banco já apagou o histórico; aqui tiramos da tela também
      setMovimentosInvestimento((lista) =>
        lista.filter((movimento) => movimento.investimentoId !== id),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function adicionarMovimento(movimento: MovimentoInvestimento) {
    try {
      await banco.inserirMovimento(movimento);
      setMovimentosInvestimento((lista) => [...lista, movimento]);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function excluirMovimento(id: string) {
    try {
      await banco.apagarMovimento(id);
      setMovimentosInvestimento((lista) =>
        lista.filter((movimento) => movimento.id !== id),
      );
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function salvarSaldoInicial(valor: number) {
    try {
      await banco.salvarSaldoInicial(valor);
      setSaldoInicial(valor);
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  async function salvarCdi(cdiAnual: number) {
    try {
      await banco.salvarCdi(cdiAnual, hoje());
      setCdi({ cdiAnual, atualizadoEm: hoje() });
      return true;
    } catch (erro) {
      avisarErro(erro);
      return false;
    }
  }

  if (carregando) {
    return <TelaCarregando texto="Carregando seus dados..." />;
  }

  if (erroAoCarregar) {
    return (
      <div className="tela-carregando">
        <span className="logo">F</span>
        <p>Não foi possível carregar seus dados.</p>
        <p className="texto-vazio">{erroAoCarregar}</p>
        <button onClick={() => window.location.reload()}>Tentar de novo</button>
      </div>
    );
  }

  return (
    <FinancasContext.Provider
      value={{
        transacoes,
        transacoesDoMes,
        todasCategoriasDespesa,
        categoriasPersonalizadas,
        mesSelecionado,
        setMesSelecionado,
        adicionarTransacao,
        editarTransacao,
        converterEmInvestimento,
        excluirTransacao,
        criarCategoria,
        excluirCategoria,
        metas,
        criarMeta,
        excluirMeta,
        movimentarMeta,
        lembretes,
        criarLembrete,
        excluirLembrete,
        alternarPagamento,
        faltaMigracaoInvestimentos,
        investimentos,
        movimentosInvestimento,
        cdi,
        criarInvestimento,
        alterarPercentualCdi,
        alterarTributacao,
        excluirInvestimento,
        adicionarMovimento,
        excluirMovimento,
        salvarCdi,
        saldoInicial,
        salvarSaldoInicial,
        quantidadeDadosLocais,
        importarDadosLocais,
        descartarDadosLocais,
        recorrencias,
        faltaMigracaoRecorrencias,
        criarRecorrencia,
        alterarValorRecorrencia,
        alternarRecorrencia,
        excluirRecorrencia,
      }}
    >
      {children}
    </FinancasContext.Provider>
  );
}

export default FinancasProvider;
