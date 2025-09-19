export interface Promocao {
  id: string;
  nome: string;
  descricao: string;
  tipo: 'desconto_percentual' | 'desconto_valor' | 'produto_gratis';
  valor: number; // percentual ou valor fixo
  ativa: boolean;
  dataInicio: Date;
  dataFim: Date;
  condicoes?: {
    valorMinimo?: number;
    quantidadeMinima?: number;
    produtosEspecificos?: string[];
    diasSemana?: number[]; // 0-6 (domingo a sábado)
  };
}

export interface RelatorioVendas {
  periodo: {
    inicio: Date;
    fim: Date;
  };
  totalVendas: number;
  quantidadePedidos: number;
  ticketMedio: number;
  produtosMaisVendidos: {
    produtoId: string;
    nomeProduto: string;
    quantidade: number;
    receita: number;
  }[];
  vendasPorDia?: {
    data: string;
    vendas: number;
    pedidos: number;
  }[];
}

export interface DashboardData {
  hoje: {
    vendas: number;
    pedidos: number;
    pizzasVendidas: number;
  };
  mes: {
    vendas: number;
    pedidos: number;
    pizzasVendidas: number;
  };
  produtosMaisVendidos: {
    nome: string;
    quantidade: number;
  }[];
}