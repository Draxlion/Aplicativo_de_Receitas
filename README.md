# Receitas App

Aplicação web para descobrir e compartilhar receitas culinárias.

## 📋 Pré-requisitos

- Node.js (versão 14 ou superior)
- MySQL (versão 5.7 ou superior)
- npm ou yarn

## 🚀 Como Executar

### 1. Configurar o Banco de Dados

**Opção 1 - Via linha de comando (Recomendado):**
```bash
# Windows (Prompt ou PowerShell)
mysql -u root -p < backend\setup-database.sql

# Linux/Mac
mysql -u root -p < backend/setup-database.sql
```

**Opção 2 - Via MySQL Workbench ou phpMyAdmin:**
1. Abra o MySQL Workbench ou phpMyAdmin
2. Conecte-se ao servidor MySQL
3. Abra o arquivo `backend/setup-database.sql`
4. Execute todo o script

**Opção 3 - Via linha de comando do MySQL:**
```bash
mysql -u root -p
```
Depois cole e execute o conteúdo de `backend/setup-database.sql`

2. (Opcional) Popule o banco com dados iniciais:
```bash
mysql -u root -p receitas_app < backend/database/seed.sql
```

### 2. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na pasta `backend/` com:

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=receitas_app
PORT=3000
```

**Importante:** 
- Se seu MySQL não tem senha, deixe `DB_PASS=` vazio
- O nome do banco DEVE ser `receitas_app` (não `receitasdb`)
- Se você já tem um arquivo `.env`, verifique se `DB_NAME=receitas_app`

### 3. Instalar Dependências

```bash
# Na pasta raiz do projeto
cd backend
npm install
```

### 4. Iniciar o Servidor Backend

```bash
# Na pasta backend
npm start
# ou para modo desenvolvimento com auto-reload
npm run dev
```

O servidor estará rodando em `http://localhost:3000`

### 5. Abrir a Aplicação

Abra o arquivo `frontend/views/index.html` no navegador ou use um servidor local.

**Importante:** Para que o login e cadastro funcionem, o backend precisa estar rodando!

## 📁 Estrutura do Projeto

```
receitas_v05/
├── backend/           # API Node.js + Express
│   ├── database/     # Scripts SQL
│   ├── src/          # Código fonte do backend
│   └── server.js     # Servidor principal
├── frontend/         # Interface do usuário
│   ├── views/        # Páginas HTML
│   ├── public/       # Assets (CSS, JS, imagens)
│   └── services/     # Serviços do frontend
└── README.md         # Este arquivo
```

## 🔧 Solução de Problemas

### Erro "Não foi possível conectar ao servidor"

1. Verifique se o backend está rodando:
   - Abra o terminal na pasta `backend/`
   - Execute `npm start`
   - Você deve ver: `✅ Servidor rodando em http://localhost:3000`

2. Verifique se a porta 3000 está disponível

3. Verifique as configurações do banco de dados no arquivo `.env`

### Erro 405 Method Not Allowed

Isso acontece quando o frontend está tentando acessar a API em um servidor estático. Certifique-se de:
- O backend está rodando na porta 3000
- O frontend está configurado para usar `http://localhost:3000` como URL base da API

## 🎯 Funcionalidades

- ✅ Cadastro de usuários
- ✅ Login de usuários
- ✅ Busca de receitas
- ✅ Chat com Chef IA para criar receitas personalizadas
- ✅ Visualização de receitas detalhadas
- ✅ Perfil de usuário

## 📝 Notas

- O backend precisa estar rodando para que login e cadastro funcionem
- As requisições da API são feitas para `http://localhost:3000` quando executado localmente
