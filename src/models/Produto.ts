export enum TipoProduto {
  PIZZA = 'pizza',
  BEBIDA = 'bebida',
  SOBREMESA = 'sobremesa',
  ACOMPANHAMENTO = 'acompanhamento'
}

export enum TamanhoPizza {
  PEQUENA = 'P',
  MEDIA = 'M',
  GRANDE = 'G',
  GIGANTE = 'GG'
}

export interface Produto {
  id: string;
  nome: string;
  tipo: TipoProduto;
  preco: number;
  descricao?: string;
  disponivel: boolean;
  categoria?: string;
}

export interface Pizza extends Produto {
  tipo: TipoProduto.PIZZA;
  tamanhos: {
    [key in TamanhoPizza]?: number; // preço por tamanho
  };
  ingredientes: string[];
}

export interface Bebida extends Produto {
  tipo: TipoProduto.BEBIDA;
  volume: string; // ex: "350ml", "2L"
  temperatura: 'gelada' | 'natural';
}

export interface Sobremesa extends Produto {
  tipo: TipoProduto.SOBREMESA;
  peso?: string;
  ingredientes?: string[];
}

export interface Acompanhamento extends Produto {
  tipo: TipoProduto.ACOMPANHAMENTO;
  porcoes?: number;
}