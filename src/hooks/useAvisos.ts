import { useContext } from "react";
import { AvisosContext } from "../context/AvisosContext";

// Atalho para usar os avisos em qualquer componente:
//   const { avisar, confirmar, perguntar } = useAvisos();
export function useAvisos() {
  const contexto = useContext(AvisosContext);

  if (!contexto) {
    throw new Error("useAvisos precisa estar dentro do <AvisosProvider>");
  }

  return contexto;
}
