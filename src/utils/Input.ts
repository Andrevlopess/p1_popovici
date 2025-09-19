import * as readline from 'readline';

export class InputManager {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async question(prompt: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(prompt, (answer) => {
        resolve(answer.trim());
      });
    });
  }

  async questionNumber(prompt: string, min?: number, max?: number): Promise<number> {
    while (true) {
      const input = await this.question(prompt);
      const num = parseFloat(input.replace(',', '.'));
      
      if (isNaN(num)) {
        console.log('Por favor, insira um número válido.');
        continue;
      }
      
      if (min !== undefined && num < min) {
        console.log(`O valor deve ser maior ou igual a ${min}.`);
        continue;
      }
      
      if (max !== undefined && num > max) {
        console.log(`O valor deve ser menor ou igual a ${max}.`);
        continue;
      }
      
      return num;
    }
  }

  async questionChoice(prompt: string, choices: string[]): Promise<number> {
    while (true) {
      console.log(prompt);
      choices.forEach((choice, index) => {
        console.log(`${index + 1}. ${choice}`);
      });
      
      const input = await this.question('Escolha uma opção: ');
      const choice = parseInt(input);
      
      if (isNaN(choice) || choice < 1 || choice > choices.length) {
        console.log('Opção inválida. Tente novamente.');
        continue;
      }
      
      return choice - 1;
    }
  }

  async confirmAction(message: string): Promise<boolean> {
    const response = await this.question(`${message} (s/n): `);
    return response.toLowerCase() === 's' || response.toLowerCase() === 'sim';
  }

  close(): void {
    this.rl.close();
  }

  pause(): Promise<void> {
    return new Promise((resolve) => {
      this.rl.question('Pressione Enter para continuar...', () => {
        resolve();
      });
    });
  }
}

export class ConsoleUtils {
  static clear(): void {
    console.clear();
  }

  static separator(): void {
    console.log('='.repeat(50));
  }

  static title(text: string): void {
    console.log('\n' + '='.repeat(50));
    console.log(`  ${text.toUpperCase()}`);
    console.log('='.repeat(50));
  }

  static subtitle(text: string): void {
    console.log(`\n--- ${text} ---`);
  }

  static success(message: string): void {
    console.log(`[SUCESSO] ${message}`);
  }

  static error(message: string): void {
    console.log(`[ERRO] ${message}`);
  }

  static warning(message: string): void {
    console.log(`[AVISO] ${message}`);
  }

  static info(message: string): void {
    console.log(`[INFO] ${message}`);
  }
}