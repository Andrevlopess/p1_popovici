import { MenuPrincipal } from './menus/MenuPrincipal.js';

async function main() {
  console.log('Iniciando Sistema de Pizzaria...');
  
  const app = new MenuPrincipal();
  
  try {
    await app.executar();
  } catch (error) {
    console.error('[ERRO] Erro fatal:', (error as Error).message);
    process.exit(1);
  }
}

// Executar aplicacao
main().catch((error) => {
  console.error('[ERRO] Falha na inicializacao:', error);
  process.exit(1);
});