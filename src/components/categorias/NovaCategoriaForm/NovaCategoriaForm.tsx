import { useState } from "react";
import { useAvisos } from "../../../hooks/useAvisos";
import "./NovaCategoriaForm.css";

interface NovaCategoriaFormProps {
  categoriasExistentes: string[];
  onCriar: (nome: string) => Promise<boolean>;
}

function NovaCategoriaForm({
  categoriasExistentes,
  onCriar,
}: NovaCategoriaFormProps) {
  const { avisar } = useAvisos();
  // O texto digitado só interessa a este formulário, então fica aqui dentro
  const [novaCategoria, setNovaCategoria] = useState("");

  async function criarCategoria() {
    const nome = novaCategoria.trim();

    if (nome === "") {
      avisar("Digite o nome da categoria.", "erro");
      return;
    }

    if (categoriasExistentes.includes(nome)) {
      avisar("Essa categoria já existe.", "erro");
      return;
    }

    if (await onCriar(nome)) {
      setNovaCategoria("");
    }
  }

  return (
    <div className="painel">
      <h3>Nova categoria de despesa</h3>
      <form
        className="nova-categoria-linha"
        onSubmit={(evento) => {
          evento.preventDefault();
          criarCategoria();
        }}
      >
        <input
          type="text"
          placeholder="Ex.: Pets, Academia..."
          aria-label="Nome da nova categoria"
          value={novaCategoria}
          onChange={(evento) => setNovaCategoria(evento.target.value)}
        />
        <button type="submit" className="botao-secundario">
          Criar
        </button>
      </form>
    </div>
  );
}

export default NovaCategoriaForm;
