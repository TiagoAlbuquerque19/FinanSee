import { createContext } from "react";

export type TipoAviso = "sucesso" | "erro" | "info";

export interface Aviso {
  id: number;
  mensagem: string;
  tipo: TipoAviso;
}

export interface OpcoesConfirmacao {
  titulo: string;
  mensagem?: string;
  textoConfirmar?: string; // padrão: "Confirmar"
  textoCancelar?: string; // padrão: "Cancelar"
  perigo?: boolean; // true = botão vermelho (para excluir/apagar)
}

export interface OpcoesPergunta {
  titulo: string;
  mensagem?: string;
  rotulo: string; // o texto em cima do campo
  valorInicial?: string;
  exemplo?: string; // o placeholder do campo
  teclado?: "decimal" | "text"; // "decimal" abre o teclado numérico no celular
  textoConfirmar?: string; // padrão: "Salvar"
}

export interface AvisosContextValue {
  // Mostra um aviso no canto da tela, que some sozinho (no lugar do alert)
  avisar: (mensagem: string, tipo?: TipoAviso) => void;
  // Abre uma janela de "tem certeza?". Devolve true se confirmou
  confirmar: (opcoes: OpcoesConfirmacao) => Promise<boolean>;
  // Abre uma janela com um campo. Devolve o texto, ou null se cancelou
  perguntar: (opcoes: OpcoesPergunta) => Promise<string | null>;
}

export const AvisosContext = createContext<AvisosContextValue | null>(null);
