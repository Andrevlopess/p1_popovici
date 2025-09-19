import type { Cliente } from '../models/Cliente.js';
import type { FormaPagamento, Pedido, StatusPedido } from '../models/Pedido.js';
import type { TamanhoPizza } from '../models/Produto.js';
import { ClienteService } from '../services/ClienteService.js';
import { PedidoService } from '../services/PedidoService.js';
import { ProdutoService } from '../services/ProdutoService.js';
import { CurrencyUtils, DateUtils } from '../utils/Helpers.js';
import { ConsoleUtils, InputManager } from '../utils/Input.js';

export class PedidoMenu {
  private pedidoService: PedidoService;
  private clienteService: ClienteService;
  private produtoService: ProdutoService;
  private input: InputManager;

  constructor(
    pedidoService: PedidoService,
    clienteService: ClienteService,
    produtoService: ProdutoService,
    input: InputManager
  ) {
    this.pedidoService = pedidoService;
    this.clienteService = clienteService;
    this.produtoService = produtoService;
    this.input = input;
  }

  async exibirMenu(): Promise<void> {
    while (true) {
      ConsoleUtils.title('GERENCIAMENTO DE PEDIDOS');
      
      const opcoes = [
        'Novo Pedido',
        'Listar Pedidos',
        'Buscar Pedido',
        'Gerar Comprovante',
        'Voltar ao Menu Principal'
      ];

      const escolha = await this.input.questionChoice('Escolha uma opcao:', opcoes);

      try {
        switch (escolha) {
          case 0: await this.novoPedido(); break;
          case 1: await this.listarPedidos(); break;
          case 2: await this.buscarPedido(); break;
          case 3: await this.gerarComprovante(); break;
          case 4: return;
        }
      } catch (error) {
        ConsoleUtils.error(`Erro: ${(error as Error).message}`);
      }
      
      await this.input.pause();
    }
  }

  private async novoPedido(): Promise<void> {
    ConsoleUtils.subtitle('NOVO PEDIDO');

    // Selecionar cliente
    const cliente = await this.selecionarCliente();
    if (!cliente) return;

    const pedido = await this.pedidoService.criarPedido(cliente.id);
    ConsoleUtils.success(`Pedido ${pedido.id} criado!`);

    // Adicionar itens
    while (true) {
      const continuar = await this.input.confirmAction('Deseja adicionar um item ao pedido?');
      if (!continuar) break;

      try {
        await this.adicionarItemAoPedido(pedido.id);
      } catch (error) {
        ConsoleUtils.error(`Erro ao adicionar item: ${(error as Error).message}`);
      }
    }

    const pedidoAtualizado = await this.pedidoService.buscarPedido(pedido.id);
    if (!pedidoAtualizado || pedidoAtualizado.itens.length === 0) {
      ConsoleUtils.warning('Pedido cancelado - nenhum item foi adicionado');
      return;
    }

    // Mostrar resumo
    this.exibirResumoPedido(pedidoAtualizado);

    // Aplicar desconto
    const aplicarDesconto = await this.input.confirmAction('Deseja aplicar desconto?');
    if (aplicarDesconto) {
      const desconto = await this.input.questionNumber('Valor do desconto: R$ ', 0, pedidoAtualizado.subtotal);
      await this.pedidoService.aplicarDesconto(pedido.id, desconto);
    }

    // Forma de pagamento
    await this.definirFormaPagamento(pedido.id);

    // Observações
    const observacoes = await this.input.question('Observações (opcional): ');

    // Finalizar pedido
    await this.pedidoService.finalizarPedido(pedido.id, observacoes || undefined);

    ConsoleUtils.success('Pedido finalizado com sucesso!');
  }

  private async selecionarCliente(): Promise<Cliente | null> {
    const opcoes = [
      'Buscar cliente existente',
      'Cadastrar novo cliente'
    ];

    const escolha = await this.input.questionChoice('Como deseja proceder?', opcoes);

    if (escolha === 0) {
      // Buscar cliente
      const termo = await this.input.question('Digite nome ou telefone do cliente: ');
      
      let clientes = await this.clienteService.buscarPorNome(termo);
      if (clientes.length === 0) {
        const cliente = await this.clienteService.buscarPorTelefone(termo);
        if (cliente) clientes = [cliente];
      }

      if (clientes.length === 0) {
        ConsoleUtils.warning('Cliente não encontrado');
        return null;
      }

      if (clientes.length === 1) {
        return clientes[0] || null;
      }

      // Múltiplos clientes encontrados
      console.log('\nClientes encontrados:');
      clientes.forEach((cliente, index) => {
        console.log(`${index + 1}. ${cliente.nome} - ${cliente.telefone}`);
      });

      const indiceCliente = await this.input.questionNumber('Escolha o cliente (número): ', 1, clientes.length) - 1;
      return clientes[indiceCliente] || null;
    } else {
      ConsoleUtils.info('Redirecionando para cadastro de cliente...');
      // Aqui seria ideal chamar o menu de cliente, mas para simplificar:
      throw new Error('Use o menu de clientes para cadastrar um novo cliente primeiro');
    }
  }

  private async adicionarItemAoPedido(pedidoId: string): Promise<void> {
    // Listar produtos disponíveis
    const produtos = await this.produtoService.listarProdutos();
    if (produtos.length === 0) {
      throw new Error('Nenhum produto disponível');
    }

    console.log('\nProdutos disponíveis:');
    produtos.forEach((produto, index) => {
      console.log(`${index + 1}. ${produto.nome}`);
      if (produto.tipo === 'pizza') {
        const pizza = produto as any;
        console.log(`   Tamanhos: ${Object.entries(pizza.tamanhos || {}).map(([t, p]) => `${t}: ${CurrencyUtils.format(p as number)}`).join(', ')}`);
      } else {
        console.log(`   Preço: ${CurrencyUtils.format(produto.preco)}`);
      }
    });

    const indiceProduto = await this.input.questionNumber('Escolha o produto (número): ', 1, produtos.length) - 1;
    const produto = produtos[indiceProduto];
    
    if (!produto) {
      throw new Error('Produto inválido');
    }

    let tamanho: TamanhoPizza | undefined;
    if (produto.tipo === 'pizza') {
      const pizza = produto as any;
      const tamanhosDisponiveis = Object.keys(pizza.tamanhos || {});
      
      console.log('\nTamanhos disponíveis:');
      tamanhosDisponiveis.forEach((t, index) => {
        console.log(`${index + 1}. ${t} - ${CurrencyUtils.format(pizza.tamanhos[t])}`);
      });

      const indiceTamanho = await this.input.questionNumber('Escolha o tamanho: ', 1, tamanhosDisponiveis.length) - 1;
      tamanho = tamanhosDisponiveis[indiceTamanho] as TamanhoPizza;
    }

    const quantidade = await this.input.questionNumber('Quantidade: ', 1);
    const observacoes = await this.input.question('Observações (opcional): ');

    await this.pedidoService.adicionarItem(
      pedidoId,
      produto.id,
      quantidade,
      tamanho,
      observacoes || undefined
    );

    ConsoleUtils.success('Item adicionado ao pedido!');
  }

  private async definirFormaPagamento(pedidoId: string): Promise<void> {
    const formasPagamento = ['dinheiro', 'cartao_credito', 'cartao_debito', 'pix'];
    const nomes = ['Dinheiro', 'Cartão de Crédito', 'Cartão de Débito', 'PIX'];

    const indiceForma = await this.input.questionChoice('Forma de pagamento:', nomes);
    const formaPagamento = formasPagamento[indiceForma] as FormaPagamento;

    await this.pedidoService.definirFormaPagamento(pedidoId, formaPagamento);
  }

  private exibirResumoPedido(pedido: Pedido): void {
    console.log(`\n=== RESUMO DO PEDIDO ${pedido.id} ===`);
    console.log(`Cliente: ${pedido.nomeCliente}`);
    console.log(`Data: ${DateUtils.formatDateTime(pedido.dataHora)}`);
    console.log('\nItens:');
    
    pedido.itens.forEach((item, index) => {
      console.log(`${index + 1}. ${item.nomeProduto}`);
      if (item.tamanho) console.log(`   Tamanho: ${item.tamanho}`);
      console.log(`   Quantidade: ${item.quantidade}x ${CurrencyUtils.format(item.precoUnitario)} = ${CurrencyUtils.format(item.precoTotal)}`);
      if (item.observacoes) console.log(`   Obs: ${item.observacoes}`);
    });

    console.log(`\nSubtotal: ${CurrencyUtils.format(pedido.subtotal)}`);
    if (pedido.desconto > 0) {
      console.log(`Desconto: -${CurrencyUtils.format(pedido.desconto)}`);
    }
    console.log(`Total: ${CurrencyUtils.format(pedido.total)}`);
    console.log(`Status: ${pedido.status.toUpperCase()}`);
  }

  private async listarPedidos(): Promise<void> {
    ConsoleUtils.subtitle('LISTA DE PEDIDOS');

    const opcoes = [
      'Todos os pedidos',
      'Pedidos pendentes',
      'Pedidos em preparo',
      'Pedidos prontos',
      'Pedidos entregues'
    ];

    const escolha = await this.input.questionChoice('Que pedidos deseja ver?', opcoes);

    let pedidos: Pedido[] = [];

    switch (escolha) {
      case 0:
        pedidos = await this.pedidoService.listarPedidos();
        break;
      case 1:
        pedidos = await this.pedidoService.listarPedidosPorStatus('pendente' as StatusPedido.PENDENTE);
        break;
      case 2:
        pedidos = await this.pedidoService.listarPedidosPorStatus('preparando' as StatusPedido.PREPARANDO);
        break;
      case 3:
        pedidos = await this.pedidoService.listarPedidosPorStatus('pronto' as StatusPedido.PRONTO);
        break;
      case 4:
        pedidos = await this.pedidoService.listarPedidosPorStatus('entregue' as StatusPedido.ENTREGUE);
        break;
    }

    if (pedidos.length === 0) {
      ConsoleUtils.warning('Nenhum pedido encontrado');
      return;
    }

    pedidos.slice(0, 10).forEach((pedido, index) => {
      console.log(`\n${index + 1}. Pedido ${pedido.id} - ${pedido.nomeCliente}`);
      console.log(`   Data: ${DateUtils.formatDateTime(pedido.dataHora)}`);
      console.log(`   Status: ${pedido.status.toUpperCase()}`);
      console.log(`   Total: ${CurrencyUtils.format(pedido.total)}`);
      console.log(`   Itens: ${pedido.itens.length}`);
    });

    if (pedidos.length > 10) {
      console.log(`\n... e mais ${pedidos.length - 10} pedidos`);
    }
  }

  private async buscarPedido(): Promise<void> {
    ConsoleUtils.subtitle('BUSCAR PEDIDO');

    const id = await this.input.question('Digite o ID do pedido: ');
    const pedido = await this.pedidoService.buscarPedido(id);

    if (!pedido) {
      ConsoleUtils.warning('Pedido não encontrado');
      return;
    }

    this.exibirResumoPedido(pedido);
  }

  private async atualizarStatus(): Promise<void> {
    ConsoleUtils.subtitle('ATUALIZAR STATUS DO PEDIDO');

    const id = await this.input.question('Digite o ID do pedido: ');
    const pedido = await this.pedidoService.buscarPedido(id);

    if (!pedido) {
      throw new Error('Pedido não encontrado');
    }

    console.log(`\nPedido: ${pedido.id} - ${pedido.nomeCliente}`);
    console.log(`Status atual: ${pedido.status.toUpperCase()}`);

    const statusDisponiveis = ['pendente', 'preparando', 'pronto', 'entregue', 'cancelado'];
    const nomesStatus = ['Pendente', 'Preparando', 'Pronto', 'Entregue', 'Cancelado'];

    const indiceStatus = await this.input.questionChoice('Novo status:', nomesStatus);
    const novoStatus = statusDisponiveis[indiceStatus] as StatusPedido;

    await this.pedidoService.atualizarStatus(id, novoStatus);
    ConsoleUtils.success(`Status do pedido atualizado para: ${novoStatus.toUpperCase()}`);
  }

  private async gerarComprovante(): Promise<void> {
    ConsoleUtils.subtitle('GERAR COMPROVANTE');

    const id = await this.input.question('Digite o ID do pedido: ');
    const comprovante = await this.pedidoService.gerarComprovante(id);

    console.log('\n' + '='.repeat(60));
    console.log('                    PIZZARIA');
    console.log('                 COMPROVANTE DE COMPRA');
    console.log('='.repeat(60));
    console.log(`Data: ${DateUtils.formatDateTime(comprovante.dataEmissao)}`);
    console.log(`Pedido: ${comprovante.pedido.id}`);
    console.log('');
    console.log('CLIENTE:');
    console.log(`Nome: ${comprovante.cliente.nome}`);
    console.log(`Telefone: ${comprovante.cliente.telefone}`);
    if (comprovante.cliente.endereco) {
      console.log(`Endereço: ${comprovante.cliente.endereco}`);
    }
    console.log('');
    console.log('ITENS:');
    console.log('-'.repeat(60));

    comprovante.pedido.itens.forEach((item, index) => {
      console.log(`${index + 1}. ${item.nomeProduto}`);
      if (item.tamanho) console.log(`   Tamanho: ${item.tamanho}`);
      console.log(`   ${item.quantidade}x ${CurrencyUtils.format(item.precoUnitario)} = ${CurrencyUtils.format(item.precoTotal)}`);
      if (item.observacoes) console.log(`   Obs: ${item.observacoes}`);
    });

    console.log('-'.repeat(60));
    console.log(`Subtotal: ${CurrencyUtils.format(comprovante.pedido.subtotal)}`);
    if (comprovante.pedido.desconto > 0) {
      console.log(`Desconto: -${CurrencyUtils.format(comprovante.pedido.desconto)}`);
    }
    console.log(`TOTAL: ${CurrencyUtils.format(comprovante.pedido.total)}`);
    console.log(`Pagamento: ${comprovante.pedido.formaPagamento.replace('_', ' ').toUpperCase()}`);
    if (comprovante.pedido.observacoes) {
      console.log(`Observações: ${comprovante.pedido.observacoes}`);
    }
    console.log('');
    console.log('Obrigado pela preferência!');
    console.log('='.repeat(60));
  }
}