import type { Bebida, Pizza, Produto, Sobremesa, TamanhoPizza, TipoProduto } from '../models/Produto.js';
import { DataManager } from '../utils/DataManager.js';
import { IdGenerator } from '../utils/Helpers.js';

export class ProdutoService {
  private dataManager: DataManager<Produto>;

  constructor() {
    const headers = [
      'id', 'nome', 'tipo', 'preco', 'descricao', 'disponivel', 
      'categoria', 'tamanhos', 'ingredientes', 'volume', 
      'temperatura', 'peso', 'porcoes'
    ];
    this.dataManager = new DataManager<Produto>('produtos', headers);
  }

  async initialize(): Promise<void> {
    await this.dataManager.load();
    
    // Se não há produtos, criar alguns produtos padrão
    const produtos = this.dataManager.getAll();
    if (produtos.length === 0) {
      await this.criarProdutosPadrao();
    }
  }

  private async criarProdutosPadrao(): Promise<void> {
    const produtos: Produto[] = [
      // Pizzas
      {
        id: IdGenerator.generate(),
        nome: 'Margherita',
        tipo: 'pizza' as TipoProduto.PIZZA,
        preco: 0, // será definido pelos tamanhos
        descricao: 'Molho de tomate, mozzarella e manjericão',
        disponivel: true,
        categoria: 'Tradicional',
        tamanhos: {
          P: 25.90,
          M: 35.90,
          G: 45.90,
          GG: 55.90
        },
        ingredientes: ['Molho de tomate', 'Mozzarella', 'Manjericão']
      } as Pizza,
      {
        id: IdGenerator.generate(),
        nome: 'Pepperoni',
        tipo: 'pizza' as TipoProduto.PIZZA,
        preco: 0,
        descricao: 'Molho de tomate, mozzarella e pepperoni',
        disponivel: true,
        categoria: 'Tradicional',
        tamanhos: {
          P: 29.90,
          M: 39.90,
          G: 49.90,
          GG: 59.90
        },
        ingredientes: ['Molho de tomate', 'Mozzarella', 'Pepperoni']
      } as Pizza,
      // Bebidas
      {
        id: IdGenerator.generate(),
        nome: 'Coca-Cola',
        tipo: 'bebida' as TipoProduto.BEBIDA,
        preco: 5.50,
        disponivel: true,
        volume: '350ml',
        temperatura: 'gelada'
      } as Bebida,
      {
        id: IdGenerator.generate(),
        nome: 'Água Mineral',
        tipo: 'bebida' as TipoProduto.BEBIDA,
        preco: 3.00,
        disponivel: true,
        volume: '500ml',
        temperatura: 'natural'
      } as Bebida,
      // Sobremesas
      {
        id: IdGenerator.generate(),
        nome: 'Pudim',
        tipo: 'sobremesa' as TipoProduto.SOBREMESA,
        preco: 8.90,
        descricao: 'Pudim de leite condensado',
        disponivel: true,
        peso: '120g'
      } as Sobremesa
    ];

    for (const produto of produtos) {
      await this.dataManager.add(produto);
    }
  }

  async cadastrarProduto(produto: Omit<Produto, 'id'>): Promise<Produto> {
    if (!produto.nome.trim()) {
      throw new Error('Nome do produto é obrigatório');
    }

    if (produto.preco < 0) {
      throw new Error('Preço não pode ser negativo');
    }

    const novoProduto: Produto = {
      ...produto,
      id: IdGenerator.generate(),
      nome: produto.nome.trim()
    };

    await this.dataManager.add(novoProduto);
    return novoProduto;
  }

  async buscarProduto(id: string): Promise<Produto | undefined> {
    return this.dataManager.find(p => p.id === id);
  }

  async listarProdutos(): Promise<Produto[]> {
    return this.dataManager.getAll()
      .filter(p => p.disponivel)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async listarPorTipo(tipo: TipoProduto): Promise<Produto[]> {
    return this.dataManager.filter(p => p.tipo === tipo && p.disponivel)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async buscarPorNome(nome: string): Promise<Produto[]> {
    const nomeLower = nome.toLowerCase();
    return this.dataManager.filter(p => 
      p.nome.toLowerCase().includes(nomeLower) && p.disponivel
    );
  }

  async atualizarProduto(id: string, dados: Partial<Omit<Produto, 'id'>>): Promise<boolean> {
    const produto = await this.buscarProduto(id);
    if (!produto) {
      throw new Error('Produto não encontrado');
    }

    if (dados.preco !== undefined && dados.preco < 0) {
      throw new Error('Preço não pode ser negativo');
    }

    const produtoAtualizado: Produto = {
      ...produto,
      ...dados
    };

    return await this.dataManager.update(p => p.id === id, produtoAtualizado);
  }

  async excluirProduto(id: string): Promise<boolean> {
    return await this.dataManager.delete(p => p.id === id);
  }

  async toggleDisponibilidade(id: string): Promise<boolean> {
    const produto = await this.buscarProduto(id);
    if (!produto) {
      throw new Error('Produto não encontrado');
    }

    return await this.atualizarProduto(id, { disponivel: !produto.disponivel });
  }

  // Métodos específicos para pizzas
  async listarPizzas(): Promise<Pizza[]> {
    return this.dataManager.filter(p => 
      p.tipo === 'pizza' && p.disponivel
    ) as Pizza[];
  }

  async obterPrecoPizza(pizzaId: string, tamanho: TamanhoPizza): Promise<number> {
    const pizza = await this.buscarProduto(pizzaId) as Pizza | undefined;
    if (!pizza || pizza.tipo !== 'pizza') {
      throw new Error('Pizza não encontrada');
    }

    const preco = pizza.tamanhos[tamanho];
    if (!preco) {
      throw new Error(`Tamanho ${tamanho} não disponível para esta pizza`);
    }

    return preco;
  }
}