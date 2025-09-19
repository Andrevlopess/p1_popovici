import type { Comprovante, FormaPagamento, ItemPedido, Pedido, StatusPedido } from '../models/Pedido.js';
import type { TamanhoPizza } from '../models/Produto.js';
import { DataManager } from '../utils/DataManager.js';
import { IdGenerator } from '../utils/Helpers.js';
import { ClienteService } from './ClienteService.js';
import { ProdutoService } from './ProdutoService.js';

export class PedidoService {
  private dataManager: DataManager<Pedido>;
  private produtoService: ProdutoService;
  private clienteService: ClienteService;

  constructor(produtoService: ProdutoService, clienteService: ClienteService) {
    const headers = [
      'id', 'clienteId', 'nomeCliente', 'itens', 'subtotal', 
      'desconto', 'total', 'formaPagamento', 'status', 
      'dataHora', 'observacoes', 'promocaoAplicada'
    ];
    this.dataManager = new DataManager<Pedido>('pedidos', headers);
    this.produtoService = produtoService;
    this.clienteService = clienteService;
  }

  async initialize(): Promise<void> {
    await this.dataManager.load();
  }

  async criarPedido(clienteId: string): Promise<Pedido> {
    const cliente = await this.clienteService.buscarCliente(clienteId);
    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    const pedido: Pedido = {
      id: IdGenerator.generateShort(),
      clienteId: cliente.id,
      nomeCliente: cliente.nome,
      itens: [],
      subtotal: 0,
      desconto: 0,
      total: 0,
      formaPagamento: 'dinheiro' as FormaPagamento.DINHEIRO,
      status: 'pendente' as StatusPedido.PENDENTE,
      dataHora: new Date()
    };

    await this.dataManager.add(pedido);
    return pedido;
  }

  async adicionarItem(pedidoId: string, produtoId: string, quantidade: number, tamanho?: TamanhoPizza, observacoes?: string): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    if (pedido.status !== 'pendente') {
      throw new Error('Não é possível modificar pedido que não está pendente');
    }

    const produto = await this.produtoService.buscarProduto(produtoId);
    if (!produto || !produto.disponivel) {
      throw new Error('Produto não encontrado ou indisponível');
    }

    if (quantidade <= 0) {
      throw new Error('Quantidade deve ser maior que zero');
    }

    let precoUnitario = produto.preco;

    // Para pizzas, usar preço do tamanho
    if (produto.tipo === 'pizza' && tamanho) {
      precoUnitario = await this.produtoService.obterPrecoPizza(produtoId, tamanho);
    }

    const item: ItemPedido = {
      produtoId: produto.id,
      nomeProduto: produto.nome,
      quantidade,
      precoUnitario,
      precoTotal: precoUnitario * quantidade,
      ...(observacoes && { observacoes }),
      ...(tamanho && { tamanho })
    };

    pedido.itens.push(item);
    this.recalcularTotais(pedido);
    
    await this.dataManager.update(p => p.id === pedidoId, pedido);
  }

  async removerItem(pedidoId: string, indiceItem: number): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    if (pedido.status !== 'pendente') {
      throw new Error('Não é possível modificar pedido que não está pendente');
    }

    if (indiceItem < 0 || indiceItem >= pedido.itens.length) {
      throw new Error('Item não encontrado');
    }

    pedido.itens.splice(indiceItem, 1);
    this.recalcularTotais(pedido);
    
    await this.dataManager.update(p => p.id === pedidoId, pedido);
  }

  async aplicarDesconto(pedidoId: string, desconto: number): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    if (desconto < 0 || desconto > pedido.subtotal) {
      throw new Error('Desconto inválido');
    }

    pedido.desconto = desconto;
    this.recalcularTotais(pedido);
    
    await this.dataManager.update(p => p.id === pedidoId, pedido);
  }

  async definirFormaPagamento(pedidoId: string, formaPagamento: FormaPagamento): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    pedido.formaPagamento = formaPagamento;
    await this.dataManager.update(p => p.id === pedidoId, pedido);
  }

  async finalizarPedido(pedidoId: string, observacoes?: string): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    if (pedido.itens.length === 0) {
      throw new Error('Pedido deve ter pelo menos um item');
    }

    pedido.status = 'preparando' as StatusPedido.PREPARANDO;
    if (observacoes) {
      pedido.observacoes = observacoes;
    }

    await this.dataManager.update(p => p.id === pedidoId, pedido);
    await this.clienteService.adicionarPedidoAoHistorico(pedido.clienteId, pedido.id);
  }

  async atualizarStatus(pedidoId: string, status: StatusPedido): Promise<void> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    pedido.status = status;
    await this.dataManager.update(p => p.id === pedidoId, pedido);
  }

  async buscarPedido(id: string): Promise<Pedido | undefined> {
    return this.dataManager.find(p => p.id === id);
  }

  async listarPedidos(): Promise<Pedido[]> {
    return this.dataManager.getAll()
      .sort((a, b) => b.dataHora.getTime() - a.dataHora.getTime());
  }

  async listarPedidosPorStatus(status: StatusPedido): Promise<Pedido[]> {
    return this.dataManager.filter(p => p.status === status)
      .sort((a, b) => b.dataHora.getTime() - a.dataHora.getTime());
  }

  async listarPedidosCliente(clienteId: string): Promise<Pedido[]> {
    return this.dataManager.filter(p => p.clienteId === clienteId)
      .sort((a, b) => b.dataHora.getTime() - a.dataHora.getTime());
  }

  async gerarComprovante(pedidoId: string): Promise<Comprovante> {
    const pedido = await this.buscarPedido(pedidoId);
    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    const cliente = await this.clienteService.buscarCliente(pedido.clienteId);
    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    return {
      pedido,
      cliente: {
        nome: cliente.nome,
        telefone: cliente.telefone,
        endereco: `${cliente.endereco.rua}, ${cliente.endereco.numero} - ${cliente.endereco.bairro}, ${cliente.endereco.cidade}`
      },
      dataEmissao: new Date()
    };
  }

  private recalcularTotais(pedido: Pedido): void {
    pedido.subtotal = pedido.itens.reduce((total, item) => total + item.precoTotal, 0);
    pedido.total = pedido.subtotal - pedido.desconto;
  }

  // Métodos para relatórios
  async obterVendasPorPeriodo(inicio: Date, fim: Date): Promise<Pedido[]> {
    return this.dataManager.filter(p => 
      p.status === 'entregue' &&
      p.dataHora >= inicio && 
      p.dataHora <= fim
    );
  }

  async obterVendasHoje(): Promise<Pedido[]> {
    const hoje = new Date();
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const fimHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 23, 59, 59);
    
    return this.obterVendasPorPeriodo(inicioHoje, fimHoje);
  }

  async obterVendasMes(mes?: number, ano?: number): Promise<Pedido[]> {
    const agora = new Date();
    const mesConsulta = mes ?? agora.getMonth();
    const anoConsulta = ano ?? agora.getFullYear();
    
    const inicio = new Date(anoConsulta, mesConsulta, 1);
    const fim = new Date(anoConsulta, mesConsulta + 1, 0, 23, 59, 59);
    
    return this.obterVendasPorPeriodo(inicio, fim);
  }
}