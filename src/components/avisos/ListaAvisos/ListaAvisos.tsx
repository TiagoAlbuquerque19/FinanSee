import { useEffect, useRef } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import type { Aviso, TipoAviso } from "../../../context/AvisosContext";
import "./ListaAvisos.css";

interface ListaAvisosProps {
  avisos: Aviso[];
  onFechar: (id: number) => void;
}

const icones: Record<TipoAviso, typeof Info> = {
  sucesso: CircleCheck,
  erro: CircleAlert,
  info: Info,
};

// Os avisos no canto da tela (os "toasts")
function ListaAvisos({ avisos, onFechar }: ListaAvisosProps) {
  const lista = useRef<HTMLDivElement>(null);

  // Uma janela aberta (<dialog>) fica numa "camada de cima" da página.
  // Para o aviso aparecer por cima dela (ex.: um erro dentro da janela de
  // editar), usamos o popover do HTML, que também vai para essa camada.
  // Mostrar de novo a cada aviso novo coloca a lista no topo da pilha.
  // (Com uma janela aberta, o aviso aparece, mas o navegador não deixa
  // clicar nele; ele some sozinho. Veja utils/cliqueNoFundo.ts)
  useEffect(() => {
    const elemento = lista.current;

    // Navegador antigo sem popover: a lista aparece normalmente (sem camada)
    if (!elemento || typeof elemento.showPopover !== "function") {
      return;
    }

    if (elemento.matches(":popover-open")) {
      elemento.hidePopover();
    }

    if (avisos.length > 0) {
      elemento.showPopover();
    }
  }, [avisos]);

  return (
    <div ref={lista} className="lista-avisos" popover="manual">
      {/* aria-live: leitores de tela anunciam os avisos que aparecem */}
      <div className="lista-avisos-itens" aria-live="polite">
        {avisos.map((aviso) => {
          const Icone = icones[aviso.tipo];

          return (
            <div
              key={aviso.id}
              className={`aviso aviso--${aviso.tipo}`}
              role={aviso.tipo === "erro" ? "alert" : "status"}
            >
              <Icone size={18} aria-hidden="true" className="aviso-icone" />
              <p>{aviso.mensagem}</p>
              <button
                className="aviso-fechar"
                onClick={() => onFechar(aviso.id)}
                aria-label="Fechar aviso"
                title="Fechar"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ListaAvisos;
