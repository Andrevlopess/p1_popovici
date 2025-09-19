import { promises as fs } from 'fs';
import { join } from 'path';

export class DataManager<T> {
  private filePath: string;
  private data: T[] = [];
  private headers: string[] = [];

  constructor(fileName: string, headers: string[]) {
    this.filePath = join(process.cwd(), 'data', `${fileName}.csv`);
    this.headers = headers;
    this.ensureDataDirectory();
  }

  private async ensureDataDirectory(): Promise<void> {
    try {
      await fs.mkdir(join(process.cwd(), 'data'), { recursive: true });
    } catch (error) {
      // Diretório já existe
    }
  }

  async load(): Promise<T[]> {
    try {
      const fileContent = await fs.readFile(this.filePath, 'utf-8');
      const lines = fileContent.trim().split('\n');
      
      if (lines.length <= 1) {
        this.data = [];
        await this.save();
        return this.data;
      }

      // Pula a primeira linha (cabeçalhos)
      const dataLines = lines.slice(1);
      this.data = dataLines.map(line => this.parseCsvLine(line));
      return this.data;
    } catch (error) {
      // Arquivo não existe, cria com cabeçalhos
      this.data = [];
      await this.save();
      return this.data;
    }
  }

  async save(): Promise<void> {
    const csvContent = [
      this.headers.join(','),
      ...this.data.map(item => this.formatCsvLine(item))
    ].join('\n');
    
    await fs.writeFile(this.filePath, csvContent, 'utf-8');
  }

  async add(item: T): Promise<void> {
    this.data.push(item);
    await this.save();
  }

  async update(predicate: (item: T) => boolean, updatedItem: T): Promise<boolean> {
    const index = this.data.findIndex(predicate);
    if (index !== -1) {
      this.data[index] = updatedItem;
      await this.save();
      return true;
    }
    return false;
  }

  async delete(predicate: (item: T) => boolean): Promise<boolean> {
    const index = this.data.findIndex(predicate);
    if (index !== -1) {
      this.data.splice(index, 1);
      await this.save();
      return true;
    }
    return false;
  }

  find(predicate: (item: T) => boolean): T | undefined {
    return this.data.find(predicate);
  }

  filter(predicate: (item: T) => boolean): T[] {
    return this.data.filter(predicate);
  }

  getAll(): T[] {
    return [...this.data];
  }

  private formatCsvLine(item: any): string {
    return this.headers.map(header => {
      const value = this.getNestedValue(item, header);
      if (value === null || value === undefined) {
        return '';
      }
      if (value instanceof Date) {
        return value.toISOString();
      }
      if (typeof value === 'object') {
        return JSON.stringify(value).replace(/"/g, '""');
      }
      return String(value).replace(/"/g, '""');
    }).map(value => `"${value}"`).join(',');
  }

  private parseCsvLine(line: string): T {
    const values = this.parseCsvValues(line);
    const item: any = {};
    
    this.headers.forEach((header, index) => {
      const value = values[index] || '';
      this.setNestedValue(item, header, this.parseValue(value));
    });
    
    return item;
  }

  private parseCsvValues(line: string): string[] {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current);
    return values;
  }

  private parseValue(value: string): any {
    if (value === '') return undefined;
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value);
    if (!isNaN(Number(value)) && value !== '') return Number(value);
    if (value.startsWith('{') || value.startsWith('[')) {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return value;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }
}