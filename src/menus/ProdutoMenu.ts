import type { Produto, TipoProduto } from '../models/Produto.js';
import { ProdutoService } from '../services/ProdutoService.js';
import { CurrencyUtils } from '../utils/Helpers.js';
import { ConsoleUtils, InputManager } from '../utils/Input.js';

export class ProdutoMenu {
  private produtoService: ProdutoService;
  private input: InputManager;

  constructor(produtoService: ProdutoService, input: InputManager) {
    this.produtoService = produtoService;
    this.input = input;
  }

  async exibirMenu(): Promise<void> {
    while (true) {
      ConsoleUtils.title('GERENCIAMENTO DE PRODUTOS');
      
      const opcoes = [
        'Listar Produtos',
        'Buscar Produto',
        'Cadastrar Produto',
        'Atualizar Produto',
        'Toggle Disponibilidade',
        'Excluir Produto',
        'Voltar ao Menu Principal'
      ];

      const escolha = await this.input.questionChoice('Escolha uma opção:', opcoes);

      try {
        switch (escolha) {
          case 0: await this.listarProdutos(); break;
          case 1: await this.buscarProduto(); break;
          case 2: await this.cadastrarProduto(); break;
          case 3: await this.atualizarProduto(); break;
          case 4: await this.toggleDisponibilidade(); break;
          case 5: await this.excluirProduto(); break;
          case 6: return;
        }
      } catch (error) {
        ConsoleUtils.error(`Erro: ${(error as Error).message}`);
      }
      
      await this.input.pause();
    }
  }

  async listarProdutos(): Promise<void> {
    ConsoleUtils.subtitle('LISTA DE PRODUTOS');

    const opcoes = [
      'Todos os Produtos',
      'Apenas Pizzas',
      'Apenas Bebidas',
      'Apenas Sobremesas',
      'Apenas Acompanhamentos'
    ];

    const escolha = await this.input.questionChoice('Que produtos deseja ver?', opcoes);

    let produtos: Produto[] = [];

    switch (escolha) {
      case 0:
        produtos = await this.produtoService.listarProdutos();
        break;
      case 1:
        produtos = await this.produtoService.listarPorTipo('pizza' as TipoProduto.PIZZA);
        break;
      case 2:
        produtos = await this.produtoService.listarPorTipo('bebida' as TipoProduto.BEBIDA);
        break;
      case 3:
        produtos = await this.produtoService.listarPorTipo('sobremesa' as TipoProduto.SOBREMESA);
        break;
      case 4:
        produtos = await this.produtoService.listarPorTipo('acompanhamento' as TipoProduto.ACOMPANHAMENTO);
        break;
    }

    if (produtos.length === 0) {
      ConsoleUtils.warning('Nenhum produto encontrado');
      return;
    }

    this.exibirListaProdutos(produtos);
  }

  private exibirListaProdutos(produtos: Produto[]): void {
    produtos.forEach((produto, index) => {
      console.log(`\n${index + 1}. ${produto.nome} ${produto.disponivel ? '[DISPONIVEL]' : '[INDISPONIVEL]'}`);
      console.log(`   ID: ${produto.id}`);
      console.log(`   Tipo: ${produto.tipo.toUpperCase()}`);
      
      if (produto.tipo === 'pizza') {
        const pizza = produto as any;
        console.log(`   Precos:`);
        Object.entries(pizza.tamanhos || {}).forEach(([tamanho, preco]) => {
          console.log(`     ${tamanho}: ${CurrencyUtils.format(preco as number)}`);
        });
        if (pizza.ingredientes) {
          console.log(`   Ingredientes: ${pizza.ingredientes.join(', ')}`);
        }
      } else {
        console.log(`   Preco: ${CurrencyUtils.format(produto.preco)}`);
      }
      
      if (produto.descricao) console.log(`   Descricao: ${produto.descricao}`);
    });
  }

  private async buscarProduto(): Promise<void> {
    ConsoleUtils.subtitle('BUSCAR PRODUTO');

    const opcoes = [
      'Por Nome',
      'Por ID'
    ];

    const tipoBusca = await this.input.questionChoice('Como deseja buscar?', opcoes);

    let produtos: Produto[] = [];

    switch (tipoBusca) {
      case 0: {
        const nome = await this.input.question('Digite o nome: ');
        produtos = await this.produtoService.buscarPorNome(nome);
        break;
      }
      case 1: {
        const id = await this.input.question('Digite o ID: ');
        const produto = await this.produtoService.buscarProduto(id);
        if (produto) produtos = [produto];
        break;
      }
    }

    if (produtos.length === 0) {
      ConsoleUtils.warning('Nenhum produto encontrado');
      return;
    }

    this.exibirListaProdutos(produtos);
  }

  private async cadastrarProduto(): Promise<void> {
    ConsoleUtils.subtitle('CADASTRAR PRODUTO');

    const nome = await this.input.question('Nome do produto: ');
    if (!nome.trim()) {
      throw new Error('Nome é obrigatório');
    }

    const tiposDisponiveis = ['pizza', 'bebida', 'sobremesa', 'acompanhamento'];
    const tipoIndex = await this.input.questionChoice('Tipo do produto:', tiposDisponiveis.map(t => t.toUpperCase()));
    const tipo = tiposDisponiveis[tipoIndex] as TipoProduto;

    const descricao = await this.input.question('Descrição (opcional): ');

    let dadosProduto: any = {
      nome: nome.trim(),
      tipo,
      preco: 0,
      disponivel: true,
      ...(descricao && { descricao })
    };

    if (tipo === 'pizza') {
      dadosProduto = await this.configurarPizza(dadosProduto);
    } else {
      const preco = await this.input.questionNumber('Preço: R$ ', 0);
      dadosProduto.preco = preco;

      if (tipo === 'bebida') {
        const volume = await this.input.question('Volume (ex: 350ml): ');
        const temperaturas = ['gelada', 'natural'];
        const tempIndex = await this.input.questionChoice('Temperatura:', temperaturas);
        
        dadosProduto.volume = volume;
        dadosProduto.temperatura = temperaturas[tempIndex];
      }
    }

    const produto = await this.produtoService.cadastrarProduto(dadosProduto);
    ConsoleUtils.success(`Produto ${produto.nome} cadastrado com sucesso! ID: ${produto.id}`);
  }

  private async configurarPizza(dadosProduto: any): Promise<any> {
    ConsoleUtils.info('Configurando preços por tamanho...');
    
    const tamanhos = ['P', 'M', 'G', 'GG'] as const;
    const precosTamanhos: any = {};

    for (const tamanho of tamanhos) {
      const incluir = await this.input.confirmAction(`Incluir tamanho ${tamanho}?`);
      if (incluir) {
        const preco = await this.input.questionNumber(`Preço ${tamanho}: R$ `, 0);
        precosTamanhos[tamanho] = preco;
      }
    }

    const ingredientes = await this.input.question('Ingredientes (separados por vírgula): ');
    
    return {
      ...dadosProduto,
      tamanhos: precosTamanhos,
      ingredientes: ingredientes ? ingredientes.split(',').map(i => i.trim()) : []
    };
  }

  private async atualizarProduto(): Promise<void> {
    ConsoleUtils.subtitle('ATUALIZAR PRODUTO');

    const id = await this.input.question('Digite o ID do produto: ');
    const produto = await this.produtoService.buscarProduto(id);

    if (!produto) {
      throw new Error('Produto não encontrado');
    }

    console.log(`\nProduto atual: ${produto.nome} - ${CurrencyUtils.format(produto.preco)}`);

    const nome = await this.input.question(`Nome (${produto.nome}): `);
    const descricao = await this.input.question(`Descrição (${produto.descricao || 'não informada'}): `);

    const dadosAtualizacao: any = {};

    if (nome.trim()) dadosAtualizacao.nome = nome.trim();
    if (descricao.trim()) dadosAtualizacao.descricao = descricao.trim();

    if (produto.tipo !== 'pizza') {
      const precoStr = await this.input.question(`Preço (${CurrencyUtils.format(produto.preco)}): `);
      const preco = parseFloat(precoStr.replace(',', '.'));
      if (!isNaN(preco) && preco >= 0) {
        dadosAtualizacao.preco = preco;
      }
    }

    if (Object.keys(dadosAtualizacao).length > 0) {
      await this.produtoService.atualizarProduto(id, dadosAtualizacao);
      ConsoleUtils.success('Produto atualizado com sucesso!');
    } else {
      ConsoleUtils.info('Nenhuma alteração feita');
    }
  }

  private async toggleDisponibilidade(): Promise<void> {
    ConsoleUtils.subtitle('ALTERAR DISPONIBILIDADE');

    const id = await this.input.question('Digite o ID do produto: ');
    const produto = await this.produtoService.buscarProduto(id);

    if (!produto) {
      throw new Error('Produto não encontrado');
    }

    console.log(`\nProduto: ${produto.nome}`);
    console.log(`Status atual: ${produto.disponivel ? 'Disponível' : 'Indisponível'}`);

    const confirmar = await this.input.confirmAction(`Deseja ${produto.disponivel ? 'desabilitar' : 'habilitar'} este produto?`);

    if (confirmar) {
      await this.produtoService.toggleDisponibilidade(id);
      ConsoleUtils.success(`Produto ${produto.disponivel ? 'desabilitado' : 'habilitado'} com sucesso!`);
    } else {
      ConsoleUtils.info('Operação cancelada');
    }
  }

  private async excluirProduto(): Promise<void> {
    ConsoleUtils.subtitle('EXCLUIR PRODUTO');

    const id = await this.input.question('Digite o ID do produto: ');
    const produto = await this.produtoService.buscarProduto(id);

    if (!produto) {
      throw new Error('Produto não encontrado');
    }

    console.log(`\nProduto: ${produto.nome}`);

    const confirmar = await this.input.confirmAction('Tem certeza que deseja excluir este produto?');

    if (confirmar) {
      await this.produtoService.excluirProduto(id);
      ConsoleUtils.success('Produto excluído com sucesso!');
    } else {
      ConsoleUtils.info('Operação cancelada');
    }
  }
}