import type { DashboardData, RelatorioVendas } from '../models/Extras.js';
import type { Pedido } from '../models/Pedido.js';
import { CurrencyUtils, DateUtils } from '../utils/Helpers.js';
import { PedidoService } from './PedidoService.js';

export class RelatorioService {
  private pedidoService: PedidoService;

  constructor(pedidoService: PedidoService) {
    this.pedidoService = pedidoService;
  }

  async gerarRelatorioVendas(inicio: Date, fim: Date): Promise<RelatorioVendas> {
    const vendas = await this.pedidoService.obterVendasPorPeriodo(inicio, fim);

    const totalVendas = vendas.reduce((total, pedido) => total + pedido.total, 0);
    const quantidadePedidos = vendas.length;
    const ticketMedio = quantidadePedidos > 0 ? totalVendas / quantidadePedidos : 0;

    // Produtos mais vendidos
    const produtosMap = new Map<string, { nome: string; quantidade: number; receita: number }>();

    vendas.forEach(pedido => {
      pedido.itens.forEach(item => {
        const key = item.produtoId;
        const existing = produtosMap.get(key);
        
        if (existing) {
          existing.quantidade += item.quantidade;
          existing.receita += item.precoTotal;
        } else {
          produtosMap.set(key, {
            nome: item.nomeProduto,
            quantidade: item.quantidade,
            receita: item.precoTotal
          });
        }
      });
    });

    const produtosMaisVendidos = Array.from(produtosMap.entries())
      .map(([produtoId, dados]) => ({
        produtoId,
        nomeProduto: dados.nome,
        quantidade: dados.quantidade,
        receita: dados.receita
      }))
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 10);

    // Vendas por dia
    const vendasPorDiaMap = new Map<string, { vendas: number; pedidos: number }>();

    vendas.forEach(pedido => {
      const dataStr = DateUtils.formatDate(pedido.dataHora);
      const existing = vendasPorDiaMap.get(dataStr);
      
      if (existing) {
        existing.vendas += pedido.total;
        existing.pedidos += 1;
      } else {
        vendasPorDiaMap.set(dataStr, {
          vendas: pedido.total,
          pedidos: 1
        });
      }
    });

    const vendasPorDia = Array.from(vendasPorDiaMap.entries())
      .map(([data, dados]) => ({
        data,
        vendas: dados.vendas,
        pedidos: dados.pedidos
      }))
      .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    return {
      periodo: { inicio, fim },
      totalVendas,
      quantidadePedidos,
      ticketMedio,
      produtosMaisVendidos,
      vendasPorDia
    };
  }

  async gerarDashboard(): Promise<DashboardData> {
    // Dados de hoje
    const vendasHoje = await this.pedidoService.obterVendasHoje();
    const pizzasVendidasHoje = this.contarPizzasVendidas(vendasHoje);

    // Dados do mês
    const vendasMes = await this.pedidoService.obterVendasMes();
    const pizzasVendidasMes = this.contarPizzasVendidas(vendasMes);

    // Produtos mais vendidos do mês
    const produtosMap = new Map<string, { nome: string; quantidade: number }>();

    vendasMes.forEach(pedido => {
      pedido.itens.forEach(item => {
        const existing = produtosMap.get(item.produtoId);
        if (existing) {
          existing.quantidade += item.quantidade;
        } else {
          produtosMap.set(item.produtoId, {
            nome: item.nomeProduto,
            quantidade: item.quantidade
          });
        }
      });
    });

    const produtosMaisVendidos = Array.from(produtosMap.values())
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 5);

    return {
      hoje: {
        vendas: vendasHoje.reduce((total, pedido) => total + pedido.total, 0),
        pedidos: vendasHoje.length,
        pizzasVendidas: pizzasVendidasHoje
      },
      mes: {
        vendas: vendasMes.reduce((total, pedido) => total + pedido.total, 0),
        pedidos: vendasMes.length,
        pizzasVendidas: pizzasVendidasMes
      },
      produtosMaisVendidos
    };
  }

  async gerarRelatorioVendasDia(data?: Date): Promise<RelatorioVendas> {
    const dataConsulta = data || new Date();
    const inicio = new Date(dataConsulta.getFullYear(), dataConsulta.getMonth(), dataConsulta.getDate());
    const fim = new Date(dataConsulta.getFullYear(), dataConsulta.getMonth(), dataConsulta.getDate(), 23, 59, 59);
    
    return this.gerarRelatorioVendas(inicio, fim);
  }

  async gerarRelatorioVendasMes(mes?: number, ano?: number): Promise<RelatorioVendas> {
    const agora = new Date();
    const mesConsulta = mes ?? agora.getMonth();
    const anoConsulta = ano ?? agora.getFullYear();
    
    const inicio = new Date(anoConsulta, mesConsulta, 1);
    const fim = new Date(anoConsulta, mesConsulta + 1, 0, 23, 59, 59);
    
    return this.gerarRelatorioVendas(inicio, fim);
  }

  private contarPizzasVendidas(pedidos: Pedido[]): number {
    return pedidos.reduce((total, pedido) => {
      return total + pedido.itens
        .filter(item => item.nomeProduto.toLowerCase().includes('pizza') || item.tamanho)
        .reduce((subtotal, item) => subtotal + item.quantidade, 0);
    }, 0);
  }

  async obterEstatisticasRapidas(): Promise<{
    totalVendasHoje: string;
    pizzasVendidasHoje: number;
    totalVendasMes: string;
    pizzasVendidasMes: number;
  }> {
    const dashboard = await this.gerarDashboard();
    
    return {
      totalVendasHoje: CurrencyUtils.format(dashboard.hoje.vendas),
      pizzasVendidasHoje: dashboard.hoje.pizzasVendidas,
      totalVendasMes: CurrencyUtils.format(dashboard.mes.vendas),
      pizzasVendidasMes: dashboard.mes.pizzasVendidas
    };
  }
}