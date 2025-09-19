import type { Cliente, Endereco } from '../models/Cliente.js';
import { DataManager } from '../utils/DataManager.js';
import { IdGenerator, ValidationUtils } from '../utils/Helpers.js';

export class ClienteService {
  private dataManager: DataManager<Cliente>;

  constructor() {
    const headers = [
      'id', 'nome', 'telefone', 'email', 
      'endereco.rua', 'endereco.numero', 'endereco.bairro', 
      'endereco.cidade', 'endereco.cep', 'endereco.complemento',
      'dataCadastro', 'historicoCompras'
    ];
    this.dataManager = new DataManager<Cliente>('clientes', headers);
  }

  async initialize(): Promise<void> {
    await this.dataManager.load();
  }

  async cadastrarCliente(dados: {
    nome: string;
    telefone: string;
    email?: string;
    endereco: Endereco;
  }): Promise<Cliente> {
    // Validações
    if (!dados.nome.trim()) {
      throw new Error('Nome é obrigatório');
    }

    if (!ValidationUtils.isValidPhone(dados.telefone)) {
      throw new Error('Telefone inválido');
    }

    if (dados.email && !ValidationUtils.isValidEmail(dados.email)) {
      throw new Error('Email inválido');
    }

    // Verificar se cliente já existe
    const clienteExistente = this.dataManager.find(
      c => c.telefone === dados.telefone || (dados.email !== undefined && c.email === dados.email)
    );

    if (clienteExistente) {
      throw new Error('Cliente já cadastrado com este telefone ou email');
    }

    const cliente: Cliente = {
      id: IdGenerator.generate(),
      nome: dados.nome.trim(),
      telefone: ValidationUtils.formatPhone(dados.telefone),
      endereco: {
        ...dados.endereco,
        cep: ValidationUtils.formatCEP(dados.endereco.cep)
      },
      dataCadastro: new Date(),
      historicoCompras: [],
      ...(dados.email && { email: dados.email.trim() })
    };

    await this.dataManager.add(cliente);
    return cliente;
  }

  async buscarCliente(id: string): Promise<Cliente | undefined> {
    return this.dataManager.find(c => c.id === id);
  }

  async buscarPorTelefone(telefone: string): Promise<Cliente | undefined> {
    const telefoneFormatado = ValidationUtils.formatPhone(telefone);
    return this.dataManager.find(c => c.telefone === telefoneFormatado);
  }

  async buscarPorNome(nome: string): Promise<Cliente[]> {
    const nomeLower = nome.toLowerCase();
    return this.dataManager.filter(c => 
      c.nome.toLowerCase().includes(nomeLower)
    );
  }

  async listarClientes(): Promise<Cliente[]> {
    return this.dataManager.getAll()
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }

  async atualizarCliente(id: string, dados: Partial<Omit<Cliente, 'id' | 'dataCadastro' | 'historicoCompras'>>): Promise<boolean> {
    const cliente = await this.buscarCliente(id);
    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    // Validações se os campos foram fornecidos
    if (dados.telefone && !ValidationUtils.isValidPhone(dados.telefone)) {
      throw new Error('Telefone inválido');
    }

    if (dados.email && !ValidationUtils.isValidEmail(dados.email)) {
      throw new Error('Email inválido');
    }

    const clienteAtualizado: Cliente = {
      ...cliente,
      ...dados,
      telefone: dados.telefone ? ValidationUtils.formatPhone(dados.telefone) : cliente.telefone,
      endereco: dados.endereco ? {
        ...dados.endereco,
        cep: ValidationUtils.formatCEP(dados.endereco.cep)
      } : cliente.endereco
    };

    return await this.dataManager.update(c => c.id === id, clienteAtualizado);
  }

  async excluirCliente(id: string): Promise<boolean> {
    const cliente = await this.buscarCliente(id);
    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    if (cliente.historicoCompras.length > 0) {
      throw new Error('Não é possível excluir cliente com histórico de compras');
    }

    return await this.dataManager.delete(c => c.id === id);
  }

  async adicionarPedidoAoHistorico(clienteId: string, pedidoId: string): Promise<void> {
    const cliente = await this.buscarCliente(clienteId);
    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    cliente.historicoCompras.push(pedidoId);
    await this.dataManager.update(c => c.id === clienteId, cliente);
  }
}