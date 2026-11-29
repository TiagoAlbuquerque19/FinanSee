import { useCallback, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AvisosContext } from "./AvisosContext";
import type {
  Aviso,
  OpcoesConfirmacao,
  OpcoesPergunta,
  TipoAviso,
} from "./AvisosContext";
import ListaAvisos from "../components/avisos/ListaAvisos/ListaAvisos";
import Janela from "../components/avisos/Janela/Janela";

// Quanto tempo cada aviso fica na tela (erros ficam mais, para dar tempo de ler)
const DURACAO: Record<TipoAviso, number> = {
  sucesso: 4000,
  info: 5000,
  erro: 8000,
};

// A janela aberta no momento: de confirmação OU de pergunta.
// "responder" é quem entrega a resposta para quem chamou confirmar/perguntar
export type JanelaAberta =
  | {
      id: number;
      tipo: "confirmacao";
      opcoes: OpcoesConfirmacao;
      responder: (resposta: boolean) => void;
    }
  | {
      id: number;
      tipo: "pergunta";
      opcoes: OpcoesPergunta;
      responder: (resposta: string | null) => void;
    };

interface AvisosProviderProps {
  children: ReactNode;
}

function AvisosProvider({ children }: AvisosProviderProps) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const proximoId = useRef(0);
  // A janela aberta também fica num ref, para poder cancelá-la se outra abrir
  const janelaAtual = useRef<JanelaAberta | null>(null);

  // Cancelar = responder "não" (confirmação) ou "nada" (pergunta)
  function cancelar(aberta: JanelaAberta) {
    if (aberta.tipo === "confirmacao") {
      aberta.responder(false);
    } else {
      aberta.responder(null);
    }
  }

  const abrirJanela = useCallback((nova: JanelaAberta) => {
    if (janelaAtual.current) {
      cancelar(janelaAtual.current);
    }

    janelaAtual.current = nova;
    setJanela(nova);
  }, []);

  const fecharJanela = useCallback(() => {
    janelaAtual.current = null;
    setJanela(null);
  }, []);

  const fecharAviso = useCallback((id: number) => {
    setAvisos((lista) => lista.filter((aviso) => aviso.id !== id));
  }, []);

  const avisar = useCallback(
    (mensagem: string, tipo: TipoAviso = "info") => {
      proximoId.current = proximoId.current + 1;
      const id = proximoId.current;

      // No máximo 3 na tela: os mais antigos saem
      setAvisos((lista) => [...lista.slice(-2), { id, mensagem, tipo }]);
      setTimeout(() => fecharAviso(id), DURACAO[tipo]);
    },
    [fecharAviso],
  );

  // Uma Promise é "uma resposta que chega depois". Guardamos a função
  // resolve dela, e a janela chama quando a pessoa clica num botão.
  // Assim quem usa pode escrever: if (await confirmar({...})) { ... }
  const confirmar = useCallback(
    (opcoes: OpcoesConfirmacao) =>
      new Promise<boolean>((resolve) => {
        proximoId.current = proximoId.current + 1;
        abrirJanela({
          id: proximoId.current,
          tipo: "confirmacao",
          opcoes,
          responder: resolve,
        });
      }),
    [abrirJanela],
  );

  const perguntar = useCallback(
    (opcoes: OpcoesPergunta) =>
      new Promise<string | null>((resolve) => {
        proximoId.current = proximoId.current + 1;
        abrirJanela({
          id: proximoId.current,
          tipo: "pergunta",
          opcoes,
          responder: resolve,
        });
      }),
    [abrirJanela],
  );

  // useMemo: o "value" só muda se as funções mudarem (elas não mudam),
  // então os componentes que usam os avisos não redesenham à toa
  const valor = useMemo(
    () => ({ avisar, confirmar, perguntar }),
    [avisar, confirmar, perguntar],
  );

  return (
    <AvisosContext.Provider value={valor}>
      {children}

      {janela && (
        // key: abrir outra janela recria o componente do zero
        <Janela key={janela.id} janela={janela} onFechar={fecharJanela} />
      )}

      <ListaAvisos avisos={avisos} onFechar={fecharAviso} />
    </AvisosContext.Provider>
  );
}

export default AvisosProvider;
