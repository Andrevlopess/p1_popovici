import type { Cliente } from '../models/Cliente.js';
import { ClienteService } from '../services/ClienteService.js';
import { ValidationUtils } from '../utils/Helpers.js';
import { ConsoleUtils, InputManager } from '../utils/Input.js';

export class ClienteMenu {
  private clienteService: ClienteService;
  private input: InputManager;

  constructor(clienteService: ClienteService, input: InputManager) {
    this.clienteService = clienteService;
    this.input = input;
  }

  async exibirMenu(): Promise<void> {
    while (true) {
      ConsoleUtils.title('GERENCIAMENTO DE CLIENTES');
      
      const opcoes = [
        'Cadastrar Cliente',
        'Buscar Cliente',
        'Listar Clientes',
        'Atualizar Cliente',
        'Excluir Cliente',
        'Voltar ao Menu Principal'
      ];

      const escolha = await this.input.questionChoice('Escolha uma opção:', opcoes);

      try {
        switch (escolha) {
          case 0: await this.cadastrarCliente(); break;
          case 1: await this.buscarCliente(); break;
          case 2: await this.listarClientes(); break;
          case 3: await this.atualizarCliente(); break;
          case 4: await this.excluirCliente(); break;
          case 5: return;
        }
      } catch (error) {
        ConsoleUtils.error(`Erro: ${(error as Error).message}`);
      }
      
      await this.input.pause();
    }
  }

  private async cadastrarCliente(): Promise<void> {
    ConsoleUtils.subtitle('CADASTRAR CLIENTE');

    const nome = await this.input.question('Nome: ');
    if (!nome.trim()) {
      throw new Error('Nome é obrigatório');
    }

    let telefone: string;
    while (true) {
      telefone = await this.input.question('Telefone (ex: 11999887766): ');
      if (ValidationUtils.isValidPhone(ValidationUtils.formatPhone(telefone))) {
        break;
      }
      ConsoleUtils.error('Telefone inválido. Use o formato (XX) XXXXX-XXXX');
    }

    const email = await this.input.question('Email (opcional): ');
    if (email && !ValidationUtils.isValidEmail(email)) {
      throw new Error('Email inválido');
    }

    // Endereço
    const rua = await this.input.question('Rua: ');
    const numero = await this.input.question('Número: ');
    const bairro = await this.input.question('Bairro: ');
    const cidade = await this.input.question('Cidade: ');
    
    let cep: string;
    while (true) {
      cep = await this.input.question('CEP (ex: 01234567): ');
      if (ValidationUtils.isValidCEP(ValidationUtils.formatCEP(cep))) {
        break;
      }
      ConsoleUtils.error('CEP inválido. Use o formato XXXXX-XXX');
    }

    const complemento = await this.input.question('Complemento (opcional): ');

    const dadosCliente: any = {
      nome,
      telefone,
      endereco: {
        rua,
        numero,
        bairro,
        cidade,
        cep,
        ...(complemento && { complemento })
      }
    };

    if (email) {
      dadosCliente.email = email;
    }

    const cliente = await this.clienteService.cadastrarCliente(dadosCliente);

    ConsoleUtils.success(`Cliente ${cliente.nome} cadastrado com sucesso! ID: ${cliente.id}`);
  }

  private async buscarCliente(): Promise<void> {
    ConsoleUtils.subtitle('BUSCAR CLIENTE');

    const opcoes = [
      'Por Nome',
      'Por Telefone',
      'Por ID'
    ];

    const tipobusca = await this.input.questionChoice('Como deseja buscar?', opcoes);

    let clientes: Cliente[] = [];

    switch (tipobusca) {
      case 0: {
        const nome = await this.input.question('Digite o nome: ');
        clientes = await this.clienteService.buscarPorNome(nome);
        break;
      }
      case 1: {
        const telefone = await this.input.question('Digite o telefone: ');
        const cliente = await this.clienteService.buscarPorTelefone(telefone);
        if (cliente) clientes = [cliente];
        break;
      }
      case 2: {
        const id = await this.input.question('Digite o ID: ');
        const cliente = await this.clienteService.buscarCliente(id);
        if (cliente) clientes = [cliente];
        break;
      }
    }

    if (clientes.length === 0) {
      ConsoleUtils.warning('Nenhum cliente encontrado');
      return;
    }

    this.exibirListaClientes(clientes);
  }

  private async listarClientes(): Promise<void> {
    ConsoleUtils.subtitle('LISTA DE CLIENTES');

    const clientes = await this.clienteService.listarClientes();
    
    if (clientes.length === 0) {
      ConsoleUtils.warning('Nenhum cliente cadastrado');
      return;
    }

    this.exibirListaClientes(clientes);
  }

  private exibirListaClientes(clientes: Cliente[]): void {
    clientes.forEach((cliente, index) => {
      console.log(`\n${index + 1}. ${cliente.nome}`);
      console.log(`   ID: ${cliente.id}`);
      console.log(`   Telefone: ${cliente.telefone}`);
      if (cliente.email) console.log(`   Email: ${cliente.email}`);
      console.log(`   Endereço: ${cliente.endereco.rua}, ${cliente.endereco.numero} - ${cliente.endereco.bairro}`);
      console.log(`   ${cliente.endereco.cidade} - ${cliente.endereco.cep}`);
      console.log(`   Cadastrado em: ${cliente.dataCadastro.toLocaleDateString('pt-BR')}`);
      console.log(`   Pedidos: ${cliente.historicoCompras.length}`);
    });
  }

  private async atualizarCliente(): Promise<void> {
    ConsoleUtils.subtitle('ATUALIZAR CLIENTE');

    const id = await this.input.question('Digite o ID do cliente: ');
    const cliente = await this.clienteService.buscarCliente(id);

    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    console.log(`\nCliente atual: ${cliente.nome} - ${cliente.telefone}`);

    const nome = await this.input.question(`Nome (${cliente.nome}): `);
    const telefone = await this.input.question(`Telefone (${cliente.telefone}): `);
    const email = await this.input.question(`Email (${cliente.email || 'não informado'}): `);

    const dadosAtualizacao: any = {};

    if (nome.trim()) dadosAtualizacao.nome = nome.trim();
    if (telefone.trim()) {
      if (!ValidationUtils.isValidPhone(ValidationUtils.formatPhone(telefone))) {
        throw new Error('Telefone inválido');
      }
      dadosAtualizacao.telefone = telefone.trim();
    }
    if (email.trim()) {
      if (!ValidationUtils.isValidEmail(email)) {
        throw new Error('Email inválido');
      }
      dadosAtualizacao.email = email.trim();
    }

    if (Object.keys(dadosAtualizacao).length > 0) {
      await this.clienteService.atualizarCliente(id, dadosAtualizacao);
      ConsoleUtils.success('Cliente atualizado com sucesso!');
    } else {
      ConsoleUtils.info('Nenhuma alteração feita');
    }
  }

  private async excluirCliente(): Promise<void> {
    ConsoleUtils.subtitle('EXCLUIR CLIENTE');

    const id = await this.input.question('Digite o ID do cliente: ');
    const cliente = await this.clienteService.buscarCliente(id);

    if (!cliente) {
      throw new Error('Cliente não encontrado');
    }

    console.log(`\nCliente: ${cliente.nome} - ${cliente.telefone}`);
    console.log(`Pedidos no histórico: ${cliente.historicoCompras.length}`);

    const confirmar = await this.input.confirmAction('Tem certeza que deseja excluir este cliente?');

    if (confirmar) {
      await this.clienteService.excluirCliente(id);
      ConsoleUtils.success('Cliente excluído com sucesso!');
    } else {
      ConsoleUtils.info('Operação cancelada');
    }
  }
}