import { ClienteService, PedidoService, ProdutoService, RelatorioService } from '../services/index.js';
import { ConsoleUtils, InputManager } from '../utils/Input.js';
import { ClienteMenu } from './ClienteMenu.js';
import { PedidoMenu } from './PedidoMenu.js';
import { ProdutoMenu } from './ProdutoMenu.js';
import { RelatorioMenu } from './RelatorioMenu.js';

export class MenuPrincipal {
  private clienteService: ClienteService;
  private produtoService: ProdutoService;
  private pedidoService: PedidoService;
  private relatorioService: RelatorioService;
  private input: InputManager;
  
  private clienteMenu: ClienteMenu;
  private produtoMenu: ProdutoMenu;
  private pedidoMenu: PedidoMenu;
  private relatorioMenu: RelatorioMenu;

  constructor() {
    // Inicializar serviços
    this.clienteService = new ClienteService();
    this.produtoService = new ProdutoService();
    this.pedidoService = new PedidoService(this.produtoService, this.clienteService);
    this.relatorioService = new RelatorioService(this.pedidoService);
    this.input = new InputManager();

    // Inicializar menus
    this.clienteMenu = new ClienteMenu(this.clienteService, this.input);
    this.produtoMenu = new ProdutoMenu(this.produtoService, this.input);
    this.pedidoMenu = new PedidoMenu(this.pedidoService, this.clienteService, this.produtoService, this.input);
    this.relatorioMenu = new RelatorioMenu(this.relatorioService, this.input);
  }

  async inicializar(): Promise<void> {
    try {
      ConsoleUtils.info('Inicializando sistema...');
      await this.clienteService.initialize();
      await this.produtoService.initialize();
      await this.pedidoService.initialize();
      ConsoleUtils.success('Sistema inicializado com sucesso!');
    } catch (error) {
      ConsoleUtils.error(`Erro ao inicializar sistema: ${(error as Error).message}`);
      throw error;
    }
  }

  async executar(): Promise<void> {
    await this.inicializar();
    
    // Exibir estatísticas rápidas na inicialização
    await this.exibirBoasVindas();

    while (true) {
      try {
        await this.exibirMenuPrincipal();
      } catch (error) {
        ConsoleUtils.error(`Erro: ${(error as Error).message}`);
        await this.input.pause();
      }
    }
  }

  private async exibirBoasVindas(): Promise<void> {
    ConsoleUtils.clear();
    console.log('\n' + '='.repeat(50));
    console.log('        SISTEMA DE GERENCIAMENTO DE PIZZARIA');
    console.log('='.repeat(50));

    try {
      const stats = await this.relatorioService.obterEstatisticasRapidas();
      
      console.log('\nRESUMO DO DIA:');
      console.log(`   Vendas: ${stats.totalVendasHoje}`);
      console.log(`   Pizzas vendidas: ${stats.pizzasVendidasHoje}`);
      
      console.log('\nRESUMO DO MES:');
      console.log(`   Vendas: ${stats.totalVendasMes}`);
      console.log(`   Pizzas vendidas: ${stats.pizzasVendidasMes}`);
    } catch {
      console.log('\nCarregando estatisticas...');
    }

    console.log('\n' + '='.repeat(50));
    console.log('Bem-vindo ao sistema! Escolha uma opcao abaixo:');
  }

  private async exibirMenuPrincipal(): Promise<void> {
    ConsoleUtils.title('MENU PRINCIPAL');

    const opcoes = [
      'Gerenciar Clientes',
      'Gerenciar Produtos', 
      'Gerenciar Pedidos',
      'Relatorios e Estatisticas',
      'Sair do Sistema'
    ];

    const escolha = await this.input.questionChoice('Escolha uma opção:', opcoes);

    switch (escolha) {
      case 0:
        await this.clienteMenu.exibirMenu();
        break;
      case 1:
        await this.produtoMenu.exibirMenu();
        break;
      case 2:
        await this.pedidoMenu.exibirMenu();
        break;
      case 3:
        await this.relatorioMenu.exibirMenu();
        break;
      case 4:
        await this.sairDoSistema();
        return;
    }
  }



  private async sairDoSistema(): Promise<void> {
    ConsoleUtils.clear();
    
    console.log('\n🍕'.repeat(20));
    console.log('         OBRIGADO POR USAR NOSSO SISTEMA!');
    console.log('🍕'.repeat(20));
    
    console.log('\n✅ Todos os dados foram salvos automaticamente.');
    console.log('💾 Backup disponível na pasta "./data"');
    console.log('\n👋 Até a próxima!');
    
    this.input.close();
    process.exit(0);
  }

  // Método para tratamento de erros não capturados
  setupErrorHandlers(): void {
    process.on('uncaughtException', (error) => {
      ConsoleUtils.error(`Erro não tratado: ${error.message}`);
      this.input.close();
      process.exit(1);
    });

    process.on('unhandledRejection', (reason) => {
      ConsoleUtils.error(`Promise rejeitada: ${reason}`);
      this.input.close();
      process.exit(1);
    });

    // Ctrl+C
    process.on('SIGINT', async () => {
      console.log('\n\n⚠️  Saída solicitada...');
      await this.sairDoSistema();
    });
  }
}