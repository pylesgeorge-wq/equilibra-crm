# Equilibra CRM — Sistema de Gestão de Propostas

CRM web completo para gestão do pipeline comercial da **Equilibra Engenharia**.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend + API | Next.js 14 (App Router + API Routes) |
| Banco de dados | PostgreSQL via **Supabase** |
| Autenticação | JWT + bcrypt |
| Hospedagem | **Vercel** |

---

## Configuração — Passo a passo

### 1. Criar projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto
2. Aguarde o banco inicializar (~1 min)
3. Vá em **SQL Editor** e execute o conteúdo de [`database/migrations/001_init.sql`](database/migrations/001_init.sql)
4. Copie a **Transaction Pooler connection string**:
   - Settings → Database → Connection string → **Transaction pooler**
   - Formato: `postgresql://postgres.[ref]:[senha]@aws-0-[região].pooler.supabase.com:6543/postgres`

### 2. Configurar variáveis de ambiente locais

```bash
cd equilibra-crm/frontend
cp .env.local.example .env.local   # ou edite o .env.local existente
```

Edite `.env.local`:
```env
DATABASE_URL=postgresql://postgres.[ref]:[senha]@aws-0-[região].pooler.supabase.com:6543/postgres
JWT_SECRET=uma_chave_longa_e_aleatoria_aqui
```

### 3. Instalar dependências e rodar o seed

```bash
cd equilibra-crm/frontend
npm install
npm run seed
```

> O seed insere 3 usuários, 6 clientes, 13 projetos e dados de exemplo realistas.

### 4. Rodar localmente

```bash
npm run dev
```

Acesse: **http://localhost:3000**

---

## Credenciais de acesso (dados de exemplo)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@equilibra.eng.br | Equilibra@2024 |
| Colaborador | carlos@equilibra.eng.br | Equilibra@2024 |
| Colaborador | ana@equilibra.eng.br | Equilibra@2024 |

---

## Deploy na Vercel

### 1. Conectar repositório

1. Acesse [vercel.com](https://vercel.com) → New Project
2. Conecte seu repositório Git
3. Configure **Root Directory** como `equilibra-crm/frontend`
4. Framework: **Next.js** (detectado automaticamente)

### 2. Variáveis de ambiente na Vercel

Em Settings → Environment Variables, adicione:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | Transaction Pooler URL do Supabase |
| `JWT_SECRET` | Chave secreta (mínimo 32 caracteres) |

### 3. Deploy

Clique em **Deploy**. A Vercel detecta o Next.js e faz o build automaticamente.

---

## Estrutura de pastas

```
equilibra-crm/
├── frontend/                      ← Projeto Next.js (deployar esta pasta)
│   ├── app/
│   │   ├── (auth)/login/          ← Página de login
│   │   ├── (app)/                 ← Layout autenticado + páginas
│   │   │   ├── dashboard/
│   │   │   ├── pipeline/[id]/
│   │   │   ├── clientes/[id]/
│   │   │   ├── revisoes/
│   │   │   └── usuarios/
│   │   └── api/                   ← API Routes (backend serverless)
│   │       ├── auth/login/
│   │       ├── auth/me/
│   │       ├── clients/[id]/
│   │       ├── projects/[id]/
│   │       ├── projects/export/
│   │       ├── revisions/[id]/
│   │       ├── users/[id]/
│   │       └── dashboard/
│   ├── components/                ← Componentes React
│   ├── lib/
│   │   ├── api.js                 ← Axios com auth interceptor
│   │   ├── apiHelpers.js          ← JWT helpers para API Routes
│   │   ├── auth.js                ← localStorage helpers
│   │   ├── db.js                  ← Pool PostgreSQL (singleton serverless)
│   │   └── utils.js               ← Formatadores + constantes
│   ├── scripts/seed.js            ← Script de seed para Supabase
│   └── package.json
├── database/
│   └── migrations/001_init.sql   ← Executar no SQL Editor do Supabase
└── README.md
```

---

## Módulos

| Módulo | Funcionalidades |
|---|---|
| **Dashboard** | KPIs, alertas de prazo (vermelho ≤3d / laranja ≤7d), gráfico de pizza e barras |
| **Pipeline** | CRUD completo, filtros, sort, histórico de status, exportação `.xlsx` |
| **Clientes** | CRUD completo, perfil com todos os projetos vinculados |
| **Revisões** | Lista geral com filtros, criação via tela de detalhe do projeto |
| **Usuários** | Gerenciamento de contas (apenas Admin) |
