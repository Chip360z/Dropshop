# 🧪 Guia de Testes — Dropshop (Mix Promoção)

> Passo a passo completo para configurar o ambiente e testar todas as funcionalidades do projeto localmente.

---

## 📋 Sumário

1. [Pré-requisitos](#1-pré-requisitos)
2. [Clonando o Repositório](#2-clonando-o-repositório)
3. [Instalando as Dependências](#3-instalando-as-dependências)
4. [Configurando o Banco de Dados (MySQL)](#4-configurando-o-banco-de-dados-mysql)
5. [Configurando as Variáveis de Ambiente (.env)](#5-configurando-as-variáveis-de-ambiente-env)
6. [Iniciando o Servidor Localmente](#6-iniciando-o-servidor-localmente)
7. [Testando o Frontend](#7-testando-o-frontend)
8. [Testando a API (Endpoints)](#8-testando-a-api-endpoints)
9. [Testando a Área Administrativa (Admin)](#9-testando-a-área-administrativa-admin)
10. [Testando Autenticação e Segurança (JWT)](#10-testando-autenticação-e-segurança-jwt)
11. [Testando Envio de E-mail (Nodemailer)](#11-testando-envio-de-e-mail-nodemailer)
12. [Testando com o Docker](#12-testando-com-o-docker)
13. [Testando o Deploy em Nuvem (Google Cloud Run)](#13-testando-o-deploy-em-nuvem-google-cloud-run)
14. [Coleção Postman](#14-coleção-postman)
15. [Problemas Comuns (Troubleshooting)](#15-problemas-comuns-troubleshooting)

---

## 1. Pré-requisitos

Certifique-se de ter instalado em sua máquina:

| Ferramenta | Versão mínima | Download |
|---|---|---|
| **Node.js** | v18.x ou superior | [nodejs.org](https://nodejs.org) |
| **npm** | v9.x ou superior | (incluído com Node.js) |
| **MySQL** | v8.x | [mysql.com](https://dev.mysql.com/downloads/) |
| **Git** | qualquer versão recente | [git-scm.com](https://git-scm.com) |
| **Git LFS** | qualquer versão | [git-lfs.github.com](https://git-lfs.github.com) |
| **Postman** *(opcional)* | qualquer versão | [postman.com](https://www.postman.com/downloads/) |
| **Docker** *(opcional)* | v20+ | [docker.com](https://www.docker.com) |

Verificar as versões instaladas:

```bash
node --version
npm --version
mysql --version
git --version
git lfs --version
```

---

## 2. Clonando o Repositório

```bash
# Clonar o projeto
git clone https://github.com/Chip360z/Site-de-vendas.git

# Entrar na pasta do projeto
cd Site-de-vendas

# Inicializar o Git LFS (necessário para arquivos de configuração .json grandes)
git lfs install
git lfs pull
```

> **⚠️ Atenção:** Este projeto usa **Git LFS** para rastrear arquivos `.json` grandes.  
> Sem `git lfs pull`, alguns arquivos de dados podem aparecer como ponteiros vazios.

---

## 3. Instalando as Dependências

```bash
npm install
```

Principais pacotes que serão instalados:

| Pacote | Função |
|---|---|
| `express` | Servidor web / API REST |
| `mysql2` | Conexão com banco de dados MySQL |
| `jsonwebtoken` | Autenticação JWT |
| `bcrypt` / `bcryptjs` | Criptografia de senhas |
| `nodemailer` | Envio de e-mails |
| `openai` | Integração com ChatGPT |
| `@google/genai` | Integração com Google Gemini |
| `multer` | Upload de imagens de produtos |
| `dotenv` | Variáveis de ambiente |
| `cors` | Controle de acesso entre origens |

---

## 4. Configurando o Banco de Dados (MySQL)

### 4.1 Criar o banco de dados

Abra o MySQL Workbench ou o terminal MySQL e execute:

```sql
CREATE DATABASE mix_promocao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4.2 Importar os scripts SQL

Execute os arquivos na seguinte ordem:

```bash
# No terminal MySQL, conectado como root:
mysql -u root -p mix_promocao < TabelaBD/mix_promocao.sql
mysql -u root -p mix_promocao < db/create_chat_tables.sql
mysql -u root -p mix_promocao < db/create_comments_table.sql
```

Ou pelo MySQL Workbench:
1. Vá em **File > Open SQL Script**
2. Abra `TabelaBD/mix_promocao.sql` → clique em **Execute (⚡)**
3. Repita para `db/create_chat_tables.sql` e `db/create_comments_table.sql`

### 4.3 Verificar as tabelas criadas

```sql
USE mix_promocao;
SHOW TABLES;
```

Tabelas esperadas (principais):

```
usuarios
produtos
pedidos
reclamacoes
conversas
mensagens
comentarios
...
```

---

## 5. Configurando as Variáveis de Ambiente (.env)

### 5.1 Copiar o arquivo de exemplo

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# Linux / macOS
cp .env.example .env
```

### 5.2 Preencher o arquivo `.env`

Abra o arquivo `.env` em um editor de texto e preencha os campos:

```env
# ── AMBIENTE ────────────────────────────────────────────────
NODE_ENV=development
PORT=3000

# ── URL DO SITE ─────────────────────────────────────────────
SITE_URL=http://localhost:3000

# ── CORS ────────────────────────────────────────────────────
ALLOWED_ORIGINS=*

# ── SEGURANÇA (JWT e criptografia) ──────────────────────────
JWT_SECRET=sua_chave_secreta_aqui_minimo_32_caracteres
CPF_SECRET=sua_chave_cpf_aqui

# ── BANCO DE DADOS (MySQL local) ────────────────────────────
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha_mysql
DB_NAME=mix_promocao

# ── E-MAIL (Nodemailer) ─────────────────────────────────────
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu_email@gmail.com
EMAIL_PASS=sua_senha_de_app_gmail

# ── OPENAI (ChatGPT) ────────────────────────────────────────
OPENAI_API_KEY=sk-...

# ── GOOGLE GEMINI ───────────────────────────────────────────
GEMINI_API_KEY=AIza...

# ── PAGBANK (Pagamentos) ────────────────────────────────────
PAGBANK_TOKEN=seu_token_pagbank
PAGBANK_ENV=sandbox
```

> **💡 Dica:** Para o e-mail funcionar com Gmail, você precisa de uma **Senha de App** do Google.  
> Acesse: [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)

---

## 6. Iniciando o Servidor Localmente

```bash
# Iniciar em modo de desenvolvimento (com logs detalhados)
npm start

# Ou diretamente com Node.js
node src/server.js
```

O servidor estará disponível em:

```
http://localhost:3000
```

Você deverá ver no terminal algo como:

```
✅ Servidor rodando na porta 3000
✅ Conectado ao banco de dados MySQL (mix_promocao)
```

---

## 7. Testando o Frontend

### 7.1 Abrir as páginas no navegador

Com o servidor rodando, abra no navegador:

| Página | URL |
|---|---|
| **Home / Loja** | `http://localhost:3000` ou `http://localhost:3000/html/index.html` |
| **Login** | `http://localhost:3000/html/login.html` |
| **Cadastro** | `http://localhost:3000/html/cadastro.html` |
| **Produtos** | `http://localhost:3000/html/produtos.html` |
| **Carrinho** | `http://localhost:3000/html/carrinho.html` |
| **Minha Conta** | `http://localhost:3000/html/minha-conta.html` |
| **Rastreamento** | `http://localhost:3000/html/rastreamento.html` |
| **Reclamações** | `http://localhost:3000/html/reclamacao.html` |
| **Chat / Suporte** | `http://localhost:3000/html/chat.html` |
| **Admin Login** | `http://localhost:3000/html/admin-login.html` |

### 7.2 Checklist de testes visuais

- [ ] Página inicial carrega os produtos corretamente
- [ ] Imagens dos produtos aparecem
- [ ] Menu de navegação funciona em desktop e mobile
- [ ] Botão de adicionar ao carrinho funciona
- [ ] Contador do carrinho atualiza

---

## 8. Testando a API (Endpoints)

### 8.1 Usando cURL no terminal

**Verificar se o servidor está online:**

```bash
curl http://localhost:3000/api/health
# ou
curl http://localhost:3000/
```

**Listar produtos:**

```bash
curl http://localhost:3000/api/produtos
```

**Buscar produto por ID:**

```bash
curl http://localhost:3000/api/produtos/1
```

**Registrar um usuário:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"nome\":\"Teste Usuario\",\"email\":\"teste@email.com\",\"senha\":\"Senha123!\"}"
```

**Fazer login:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"teste@email.com\",\"senha\":\"Senha123!\"}"
```

> **📌 Guarde o token JWT** retornado pelo login — será necessário para os próximos testes!

**Acessar rota protegida (substitua `SEU_TOKEN_JWT`):**

```bash
curl http://localhost:3000/api/minha-conta \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

**Buscar CEP / frete (Correios):**

```bash
curl http://localhost:3000/api/cep/01310100
```

**Enviar reclamação:**

```bash
curl -X POST http://localhost:3000/api/reclamacao \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -d "{\"assunto\":\"Produto com defeito\",\"mensagem\":\"Recebi o produto quebrado.\"}"
```

**Listar conversas do chat:**

```bash
curl http://localhost:3000/api/conversations \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

### 8.2 Principais rotas da API

| Método | Rota | Descrição | Auth? |
|---|---|---|---|
| `GET` | `/api/produtos` | Lista todos os produtos | ❌ |
| `GET` | `/api/produtos/:id` | Busca produto por ID | ❌ |
| `POST` | `/api/auth/register` | Cadastrar usuário | ❌ |
| `POST` | `/api/auth/login` | Login e geração de token JWT | ❌ |
| `GET` | `/api/minha-conta` | Dados do usuário logado | ✅ |
| `GET` | `/api/pedidos` | Listar pedidos do usuário | ✅ |
| `POST` | `/api/pedidos` | Criar novo pedido | ✅ |
| `POST` | `/api/reclamacao` | Enviar reclamação | ✅ |
| `GET` | `/api/reclamacoes` | Listar reclamações (admin) | ✅ Admin |
| `GET` | `/api/conversations` | Listar conversas do chat | ✅ |
| `POST` | `/api/conversations` | Criar nova conversa | ✅ |
| `GET` | `/api/cep/:cep` | Buscar endereço por CEP | ❌ |
| `POST` | `/api/pagamento` | Iniciar pagamento PagBank | ✅ |
| `POST` | `/api/ai/chat` | Chat com IA (Gemini/OpenAI) | ✅ |
| `GET` | `/api/admin/produtos` | Painel admin — produtos | ✅ Admin |
| `POST` | `/api/admin/produtos` | Cadastrar produto (admin) | ✅ Admin |
| `DELETE` | `/api/admin/produtos/:id` | Remover produto (admin) | ✅ Admin |

---

## 9. Testando a Área Administrativa (Admin)

### 9.1 Acessar o painel admin

1. Abra `http://localhost:3000/html/admin-login.html`
2. Use as credenciais de administrador cadastradas no banco
3. Após login, você será redirecionado ao painel

### 9.2 Funcionalidades para testar no Admin

- [ ] **Cadastrar produto:** Preencha nome, descrição, preço, estoque e faça upload de imagem
- [ ] **Editar produto:** Clique em um produto e altere os dados
- [ ] **Excluir produto:** Remova um produto de teste
- [ ] **Ver pedidos:** Visualize os pedidos realizados por clientes
- [ ] **Gerenciar reclamações:** Visualize e responda reclamações
- [ ] **Chat de suporte:** Acesse as conversas dos clientes

---

## 10. Testando Autenticação e Segurança (JWT)

### 10.1 Fluxo completo de autenticação

```bash
# 1. Registrar usuário
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"nome\":\"João Silva\",\"email\":\"joao@teste.com\",\"senha\":\"MinhaS3nha!\"}"

# 2. Fazer login → guardar o token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"joao@teste.com\",\"senha\":\"MinhaS3nha!\"}"

# 3. Usar o token na rota protegida
curl http://localhost:3000/api/minha-conta \
  -H "Authorization: Bearer <TOKEN_DO_PASSO_2>"
```

### 10.2 Verificar proteção das rotas

```bash
# Deve retornar 401 Unauthorized (sem token)
curl http://localhost:3000/api/minha-conta

# Deve retornar 403 Forbidden (token inválido)
curl http://localhost:3000/api/minha-conta \
  -H "Authorization: Bearer token_invalido_aqui"
```

---

## 11. Testando Envio de E-mail (Nodemailer)

Certifique-se de que as variáveis `EMAIL_HOST`, `EMAIL_USER` e `EMAIL_PASS` estão preenchidas no `.env`.

### 11.1 Testar via API

```bash
# Solicitar redefinição de senha (dispara e-mail)
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"seu_email_de_teste@gmail.com\"}"
```

### 11.2 Verificar no terminal

Você deverá ver no terminal do servidor:

```
✅ E-mail enviado para: seu_email_de_teste@gmail.com
```

> **⚠️ Gmail:** Use uma **Senha de App** (não a senha normal da conta).  
> Ative em: [myaccount.google.com/security](https://myaccount.google.com/security) > **Verificação em duas etapas** > **Senhas de App**

---

## 12. Testando com o Docker

Caso prefira rodar o projeto em container sem instalar Node.js ou MySQL localmente:

### 12.1 Build da imagem

```bash
docker build -t dropshop .
```

### 12.2 Rodar o container

```bash
docker run -d \
  -p 3000:3000 \
  --env-file .env \
  --name dropshop-local \
  dropshop
```

### 12.3 Verificar se está rodando

```bash
docker ps
docker logs dropshop-local
```

Acesse `http://localhost:3000` no navegador.

### 12.4 Parar o container

```bash
docker stop dropshop-local
docker rm dropshop-local
```

---

## 13. Testando o Deploy em Nuvem (Google Cloud Run)

> Para testar em produção, use o script de deploy já incluído no projeto.

```bash
# Dar permissão de execução (Linux/macOS)
chmod +x cloud-run-deploy.sh

# Executar o deploy
./cloud-run-deploy.sh
```

Após o deploy, acesse a URL gerada pelo Cloud Run e repita os testes das seções 7 e 8 usando essa URL no lugar de `http://localhost:3000`.

---

## 14. Coleção Postman

O projeto inclui uma coleção Postman pronta para importar e testar todos os endpoints rapidamente.

### 14.1 Importar no Postman

1. Abra o **Postman**
2. Clique em **Import**
3. Selecione o arquivo: `MixPromocao.postman_collection.json`
4. A coleção aparecerá no painel esquerdo

### 14.2 Configurar variável de ambiente no Postman

1. Crie um **Environment** no Postman chamado `Dropshop Local`
2. Adicione as variáveis:

| Variável | Valor |
|---|---|
| `base_url` | `http://localhost:3000` |
| `token` | *(preencher após fazer login)* |

3. Após fazer login via Postman, copie o token JWT e cole na variável `token`
4. Todas as requisições autenticadas usarão `{{token}}` automaticamente

---

## 15. Problemas Comuns (Troubleshooting)

### ❌ `ECONNREFUSED` — Servidor não conecta ao banco

**Causa:** MySQL não está rodando ou as credenciais estão erradas.

**Solução:**
```bash
# Iniciar o MySQL (Windows)
net start MySQL80

# Verificar se está rodando
mysql -u root -p -e "SHOW DATABASES;"
```
Confirme que `DB_HOST`, `DB_USER`, `DB_PASSWORD` e `DB_NAME` no `.env` estão corretos.

---

### ❌ `Cannot find module` — Dependência não instalada

**Solução:**
```bash
npm install
```

---

### ❌ Porta 3000 já em uso

```bash
# Windows — verificar qual processo usa a porta
netstat -ano | findstr :3000

# Matar o processo (substitua PID pelo número encontrado)
taskkill /PID <PID> /F

# Ou mudar a porta no .env
PORT=3001
```

---

### ❌ Erro de Git LFS ao clonar

```bash
git lfs install
git lfs pull
```

---

### ❌ Token JWT expirado / inválido

Faça login novamente para gerar um novo token:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"seu@email.com\",\"senha\":\"suaSenha\"}"
```

---

### ❌ Upload de imagem falha

Certifique-se de que a pasta de uploads existe e tem permissão de escrita:

```bash
# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path "src/public/uploads"
```

---

## 📁 Estrutura de Arquivos Relevantes para os Testes

```
Site-de-vendas/
├── src/
│   ├── server.js              # Ponto de entrada do servidor
│   ├── scripts/               # Rotas e controllers da API
│   └── services/              # Serviços (e-mail, pagamento, IA...)
├── db/
│   ├── create_chat_tables.sql # Script SQL — tabelas de chat
│   └── create_comments_table.sql
├── TabelaBD/
│   └── mix_promocao.sql       # Script SQL principal
├── MixPromocao.postman_collection.json  # Coleção Postman
├── Dockerfile                 # Configuração Docker
├── cloud-run-deploy.sh        # Script de deploy GCP
├── .env.example               # Modelo do arquivo de variáveis
└── README-TESTES.md           # Este arquivo
```

---

## 🤝 Contribuindo

1. Faça um fork do repositório
2. Crie uma branch para sua funcionalidade: `git checkout -b feature/nova-funcionalidade`
3. Commit suas alterações: `git commit -m "feat: adiciona nova funcionalidade"`
4. Push para a branch: `git push origin feature/nova-funcionalidade`
5. Abra um **Pull Request**

---

## 📄 Licença

Este projeto está sob a licença ISC. Consulte o arquivo `package.json` para mais detalhes.

---

> **Desenvolvido por Rodrigo dos Santos** — Projeto de TCC, Bacharelado em Sistemas de Informação.
