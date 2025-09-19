import { RelatorioService } from '../services/RelatorioService.js';
import { CurrencyUtils } from '../utils/Helpers.js';
import { ConsoleUtils, InputManager } from '../utils/Input.js';

export class RelatorioMenu {
  private relatorioService: RelatorioService;
  private input: InputManager;

  constructor(relatorioService: RelatorioService, input: InputManager) {
    this.relatorioService = relatorioService;
    this.input = input;
  }

  async exibirMenu(): Promise<void> {
    while (true) {
      ConsoleUtils.title('RELATÓRIOS E ESTATÍSTICAS');
      
      const opcoes = [
        'Dashboard Resumido',
        'Vendas de Hoje',
        'Vendas do Mes',
        'Voltar ao Menu Principal'
      ];

      const escolha = await this.input.questionChoice('Escolha uma opção:', opcoes);

      try {
        switch (escolha) {
          case 0: await this.exibirDashboard(); break;
          case 1: await this.relatorioVendasHoje(); break;
          case 2: await this.relatorioVendasMes(); break;
          case 3: return;
        }
      } catch (error) {
        ConsoleUtils.error(`Erro: ${(error as Error).message}`);
      }
      
      await this.input.pause();
    }
  }

  private async exibirDashboard(): Promise<void> {
    ConsoleUtils.subtitle('DASHBOARD - VISAO GERAL');

    const dashboard = await this.relatorioService.gerarDashboard();

    console.log('\nVENDAS DE HOJE:');
    console.log(`   Faturamento: ${CurrencyUtils.format(dashboard.hoje.vendas)}`);
    console.log(`   Pedidos: ${dashboard.hoje.pedidos}`);
    console.log(`   Pizzas Vendidas: ${dashboard.hoje.pizzasVendidas}`);

    console.log('\nVENDAS DO MES:');
    console.log(`   Faturamento: ${CurrencyUtils.format(dashboard.mes.vendas)}`);
    console.log(`   Pedidos: ${dashboard.mes.pedidos}`);
    console.log(`   Pizzas Vendidas: ${dashboard.mes.pizzasVendidas}`);

    if (dashboard.produtosMaisVendidos.length > 0) {
      console.log('\nPRODUTOS MAIS VENDIDOS (MES):');
      dashboard.produtosMaisVendidos.forEach((produto, index) => {
        console.log(`   ${index + 1}. ${produto.nome}: ${produto.quantidade} unidades`);
      });
    }

    const ticketMedio = dashboard.mes.pedidos > 0 ? dashboard.mes.vendas / dashboard.mes.pedidos : 0;
    console.log(`\nTicket Medio do Mes: ${CurrencyUtils.format(ticketMedio)}`);
  }

  private async relatorioVendasHoje(): Promise<void> {
    ConsoleUtils.subtitle('VENDAS DE HOJE');

    const relatorio = await this.relatorioService.gerarRelatorioVendasDia(new Date());
    
    console.log('\nRESUMO DO DIA:');
    console.log(`   Total de Vendas: ${CurrencyUtils.format(relatorio.totalVendas)}`);
    console.log(`   Pedidos: ${relatorio.quantidadePedidos}`);
    console.log(`   Ticket Medio: ${CurrencyUtils.format(relatorio.ticketMedio)}`);

    if (relatorio.produtosMaisVendidos.length > 0) {
      console.log('\nPRODUTOS VENDIDOS HOJE:');
      relatorio.produtosMaisVendidos.slice(0, 5).forEach((produto, index) => {
        console.log(`   ${index + 1}. ${produto.nomeProduto}: ${produto.quantidade} unidades`);
      });
    }
  }

  private async relatorioVendasMes(): Promise<void> {
    ConsoleUtils.subtitle('VENDAS DO MES');

    const relatorio = await this.relatorioService.gerarRelatorioVendasMes();
    
    console.log('\nRESUMO DO MES:');
    console.log(`   Total de Vendas: ${CurrencyUtils.format(relatorio.totalVendas)}`);
    console.log(`   Pedidos: ${relatorio.quantidadePedidos}`);
    console.log(`   Ticket Medio: ${CurrencyUtils.format(relatorio.ticketMedio)}`);

    if (relatorio.produtosMaisVendidos.length > 0) {
      console.log('\nPRODUTOS MAIS VENDIDOS:');
      relatorio.produtosMaisVendidos.slice(0, 5).forEach((produto, index) => {
        console.log(`   ${index + 1}. ${produto.nomeProduto}: ${produto.quantidade} unidades`);
      });
    }
  }


}