export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  email?: string;
  endereco: Endereco;
  dataCadastro: Date;
  historicoCompras: string[]; // IDs dos pedidos
}

export interface Endereco {
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  cep: string;
  complemento?: string;
}