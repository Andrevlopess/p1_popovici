import { TamanhoPizza } from './Produto.js';

export enum StatusPedido {
  PENDENTE = 'pendente',
  PREPARANDO = 'preparando',
  PRONTO = 'pronto',
  ENTREGUE = 'entregue',
  CANCELADO = 'cancelado'
}

export enum FormaPagamento {
  DINHEIRO = 'dinheiro',
  CARTAO_CREDITO = 'cartao_credito',
  CARTAO_DEBITO = 'cartao_debito',
  PIX = 'pix'
}

export interface ItemPedido {
  produtoId: string;
  nomeProduto: string;
  quantidade: number;
  precoUnitario: number;
  precoTotal: number;
  observacoes?: string;
  tamanho?: TamanhoPizza; // apenas para pizzas
}

export interface Pedido {
  id: string;
  clienteId: string;
  nomeCliente: string;
  itens: ItemPedido[];
  subtotal: number;
  desconto: number;
  total: number;
  formaPagamento: FormaPagamento;
  status: StatusPedido;
  dataHora: Date;
  observacoes?: string;
  promocaoAplicada?: string;
}

export interface Comprovante {
  pedido: Pedido;
  cliente: {
    nome: string;
    telefone: string;
    endereco?: string;
  };
  dataEmissao: Date;
}