<div align="center">

# 🛒 Dropshop (Mix Promoção)
### Plataforma Completa de E-commerce com Node.js, Express, MySQL e Inteligência Artificial

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Secure-black?style=for-the-badge&logo=jsonwebtokens)
![Docker](https://img.shields.io/badge/Docker-Supported-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue?style=for-the-badge)

<p align="center">
  <b>Guia oficial de instalação e execução do projeto em qualquer máquina (Windows, Linux ou macOS).</b>
</p>

---

</div>

## 📌 Sobre o Projeto

O **Dropshop** é um sistema completo de comércio eletrônico (dropshipping) moderno com:
- **Frontend Interativo:** Catálogo de produtos, carrinho de compras, rastreamento de encomendas, central de atendimento e painel administrativo.
- **Backend Robusto:** API RESTful construída em Node.js e Express com autenticação segura via JSON Web Tokens (JWT) e criptografia de senhas com Bcrypt.
- **Banco de Dados Relacional:** MySQL com estrutura normalizada de produtos, pedidos, clientes e mensagens.
- **Recursos Inteligentes:** Atendimento com IA integrada (Google Gemini e OpenAI) e notificações automáticas via Nodemailer.

---

## 💻 Pré-requisitos do Sistema

Antes de iniciar, certifique-se de ter instalado no seu computador:

1. **[Node.js](https://nodejs.org/)** (versão 18.x ou superior recomendada)
2. **[Git](https://git-scm.com/)**
3. **[MySQL Server](https://dev.mysql.com/downloads/mysql/)** (ou ferramenta tipo XAMPP / WampServer)
4. Um editor de código (recomendado **[VS Code](https://code.visualstudio.com/)**)

> 💡 **Para usuários Windows:** Caso o PowerShell mostre erro de permissão para rodar scripts (`PSSecurityException`), abra o PowerShell como Administrador e rode:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
> ```

---

## 🚀 Passo a Passo: Instalação e Execução

### 1️⃣ Clonar o Repositório

Abra o seu terminal (ou Git Bash) e clone o projeto:

```bash
git clone https://github.com/Chip360z/Site-de-vendas.git
```

Entre na pasta do projeto:

```bash
cd Site-de-vendas
```
*(ou `cd Dropshop` caso a pasta local tenha este nome)*

---

### 2️⃣ Instalar as Dependências

Execute o gerenciador de pacotes para baixar todas as bibliotecas necessárias:

```bash
npm install
```

---

### 3️⃣ Configurar o Banco de Dados (MySQL)

1. Abra o seu cliente MySQL (MySQL Workbench, DBeaver, phpMyAdmin ou terminal):
2. Crie o banco de dados:
   ```sql
   CREATE DATABASE mix_promocao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Importe os arquivos SQL localizados nas pastas do projeto:
   - `TabelaBD/mix_promocao.sql` *(estrutura principal e dados iniciais)*
   - `db/create_chat_tables.sql` *(tabelas de suporte e chat)*
   - `db/create_comments_table.sql` *(tabela de avaliações)*

---

### 4️⃣ Configurar as Variáveis de Ambiente (`.env`)

Crie uma cópia do arquivo `.env.example` com o nome `.env`:

* **No Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
* **No Linux / macOS (Bash):**
  ```bash
  cp .env.example .env
  ```

Abra o arquivo `.env` gerado e preencha as configurações do seu banco e chaves:

```env
PORT=3000
NODE_ENV=development

# Conexão com o MySQL local
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha_do_mysql
DB_NAME=mix_promocao

# Segurança e JWT
JWT_SECRET=sua_chave_secreta_jwt_super_segura
CPF_SECRET=sua_chave_secreta_criptografia_cpf
```

---

### 5️⃣ Iniciar o Projeto em Modo Desenvolvimento

Para rodar o backend junto com o frontend sincronizado via **Live Server**:

```bash
npm run dev
```

✨ **O que vai acontecer automaticamente:**
- O servidor **Node.js/Express** subirá na porta `3000`.
- O **Live Server** subirá na porta `5501` e **abrirá o navegador automaticamente** na página inicial!

---

## 🛑 Como Parar o Servidor

Você pode interromper a execução a qualquer momento:

* **Pelo Teclado:** Pressione `Ctrl + C` no terminal onde está rodando e confirme com `S`.
* **Por Comando:** Abra outro terminal e rode:
  ```bash
  npm run stop
  ```

---

## 📑 Principais Scripts Disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o backend (`porta 3000`) e abre o frontend com live reload (`porta 5501`). |
| `npm run stop` | Derruba processos presos nas portas 3000 e 5501. |
| `npm run dev:clean` | Limpa as portas antes de iniciar o ambiente de desenvolvimento. |
| `npm start` | Inicia apenas o servidor Node.js backend. |
| `npm test` | Executa a suíte de testes. |

---

## 🌐 URLs de Acesso

Com o projeto rodando, acesse no navegador:

- **Loja / Home:** [http://127.0.0.1:5501/index.html](http://127.0.0.1:5501/index.html)
- **API Backend:** [http://localhost:3000](http://localhost:3000)
- **Login de Usuário:** [http://127.0.0.1:5501/html/login.html](http://127.0.0.1:5501/html/login.html)
- **Painel Administrativo:** [http://127.0.0.1:5501/html/admin-login.html](http://127.0.0.1:5501/html/admin-login.html)

---

## 🔧 Solução de Problemas Comuns (FAQ)

<details>
<summary><b>1. 'npm' ou 'node' não é reconhecido como comando interno</b></summary>

Adicione o caminho de instalação do Node às variáveis de ambiente do Windows:
```powershell
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";D:\Programas\node", "User")
```
Depois feche e reabra o terminal.
</details>

<details>
<summary><b>2. Erro de execução de script no PowerShell (PSSecurityException)</b></summary>

Execute no terminal:
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
```
</details>

<details>
<summary><b>3. Erro de porta já em uso (EADDRINUSE: 3000 ou 5501)</b></summary>

Execute o script de liberação de portas:
```bash
npm run stop
```
E depois inicie novamente com `npm run dev`.
</details>

<details>
<summary><b>4. Erro de conexão com banco de dados (ECONNREFUSED)</b></summary>

Verifique se o serviço do MySQL está rodando no computador e confira as credenciais (`DB_USER`, `DB_PASSWORD` e `DB_NAME`) configuradas no seu arquivo `.env`.
</details>

---

## 📁 Estrutura do Projeto

```text
Dropshop/
├── src/
│   ├── server.js          # Servidor principal Node.js / Express e API REST
│   └── public/            # Frontend da loja e painel administrativo
│       ├── index.html     # Página inicial (vitrine e carrossel)
│       ├── admin-area.html# Painel administrativo
│       ├── css/           # Estilos das páginas e componentes
│       └── js/            # Scripts do frontend e integração com a API
├── scripts/               # Scripts de automação, build de docs e publicação
├── docs/                  # Versão compilada/preparada para publicação (GitHub Pages)
├── TabelaBD/              # Script SQL principal do banco de dados
├── db/                    # Scripts SQL complementares (chat e comentários)
├── package.json           # Dependências e scripts npm
└── README.md              # Documentação do projeto
```

---

## 🏷️ Versão do Projeto

<!-- VERSION_START -->
- **Versão atual:** `V1.0.7`
<!-- VERSION_END -->

> Para publicar uma nova versão automaticamente (atualizando `docs/`, `package.json`, `README.md`, commit, tag e push para o GitHub), execute `npm run publish` ou `npm run github:push`.

---

## 👨‍💻 Autor

Desenvolvido por **Rodrigo dos Santos**  
Projeto de Conclusão de Curso (TCC) — *Bacharelado em Sistemas de Informação* 🎓

---
<div align="center">
  <sub>Construído com dedicação e boas práticas de engenharia de software.</sub>
</div>
