import { randomUUID } from 'crypto';

export class IdGenerator {
  static generate(): string {
    return randomUUID();
  }

  static generateShort(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
}

export class DateUtils {
  static formatDateTime(date: Date): string {
    return date.toLocaleString('pt-BR');
  }

  static formatDate(date: Date): string {
    return date.toLocaleDateString('pt-BR');
  }

  static isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  static isSameMonth(date: Date, compareDate: Date = new Date()): boolean {
    return date.getMonth() === compareDate.getMonth() && 
           date.getFullYear() === compareDate.getFullYear();
  }

  static getStartOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  static getEndOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
  }
}

export class CurrencyUtils {
  static format(value: number): string {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  static parse(value: string): number {
    return parseFloat(value.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
  }
}

export class ValidationUtils {
  static isValidEmail(email: string): boolean {
    return email.includes('@') && email.includes('.');
  }

  static isValidPhone(phone: string): boolean {
    const digits = phone.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 11;
  }

  static formatPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 11) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    } else if (digits.length === 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return digits;
  }

  static isValidCEP(cep: string): boolean {
    const digits = cep.replace(/\D/g, '');
    return digits.length === 8;
  }

  static formatCEP(cep: string): string {
    const digits = cep.replace(/\D/g, '');
    if (digits.length === 8) {
      return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    }
    return digits;
  }
}