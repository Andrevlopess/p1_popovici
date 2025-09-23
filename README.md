# Sistema de Gerenciamento de Pizzaria

Participantes:
    - André Vitor Lopes. RA 2504686.
    - Igor Aparecido Soares Lacerda. RA 2304073.
    - João Pedro Gomes Ribeiro. RA 2506322.
    - Erick de Souza Cardoso. RA 2512307.

### Diagrama

![alt text](image.png)

O sistema de gerenciamento de pizzaria funciona através do terminal com um loop de menu infinito, permitindo que o usuário navegue entre diferentes menus para gerenciar clientes, produtos e pedidos. Cada menu oferece opções específicas para listar, adicionar, editar e remover itens, bem como funcionalidades adicionais como aplicar promoções e gerar relatórios.

O projeto utiliza de arquivos csv para armazenamento e manipulação dos dados, os arquivos são lidos e desestruturados através da biblioteca `fs`, uma biblioteca nativa do Node.js, e a biblioteca `csv-parse`, que facilita a conversão dos dados CSV em objetos JavaScript. A escrita dos dados atualizados de volta aos arquivos CSV é feita utilizando a biblioteca `csv-writer`, que simplifica o processo de formatação e gravação dos dados em formato CSV.

Principais módulos e funcionalidades:
 - Cadastro e gerenciamento de clientes
 - Cadastro e gerenciamento de produtos (pizzas, bebidas, etc.)
 - Registro e acompanhamento de pedidos

Para executar o programa, basta clonar o repositório, instalar as dependências com `npm install`, transpilar o código TypeScript com `npm run build` e iniciar o sistema com `npm start`.

# p1_popovici
