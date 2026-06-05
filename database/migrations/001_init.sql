-- ============================================================
-- Equilibra CRM — Schema inicial
-- ============================================================

-- Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ============================================================
-- ENUMs
-- ============================================================

CREATE TYPE user_role AS ENUM ('admin', 'colaborador');

CREATE TYPE project_status AS ENUM (
  'lead',
  'proposta_a_enviar',
  'proposta_enviada',
  'negociacao',
  'ganho',
  'perdido',
  'cancelado',
  'standby'
);

CREATE TYPE client_segmento AS ENUM (
  'industria',
  'construcao_civil',
  'infraestrutura',
  'mineracao',
  'oleo_e_gas',
  'agronegocio',
  'comercial',
  'outro'
);

CREATE TYPE tipo_revisao AS ENUM (
  'orcamento',
  'escopo_tecnico',
  'ambos'
);

CREATE TYPE status_revisao AS ENUM (
  'pendente',
  'em_andamento',
  'enviada',
  'aprovada'
);

-- ============================================================
-- Sequências para IDs amigáveis
-- ============================================================

CREATE SEQUENCE IF NOT EXISTS seq_clientes START 1;
CREATE SEQUENCE IF NOT EXISTS seq_projetos START 1;

-- ============================================================
-- Tabela: users
-- ============================================================

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          user_role NOT NULL DEFAULT 'colaborador',
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(active);

-- ============================================================
-- Tabela: clients
-- ============================================================

CREATE TABLE clients (
  id                           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_code                  VARCHAR(20) NOT NULL UNIQUE,
  razao_social                 VARCHAR(255) NOT NULL,
  nome_fantasia                VARCHAR(255),
  cnpj                         VARCHAR(18),
  segmento                     client_segmento,
  contato_principal_nome       VARCHAR(255),
  contato_principal_cargo      VARCHAR(255),
  contato_principal_telefone   VARCHAR(50),
  contato_principal_email      VARCHAR(255),
  contato_secundario_nome      VARCHAR(255),
  contato_secundario_cargo     VARCHAR(255),
  contato_secundario_telefone  VARCHAR(50),
  contato_secundario_email     VARCHAR(255),
  cidade                       VARCHAR(255),
  estado                       VARCHAR(2),
  observacoes                  TEXT,
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_code ON clients(client_code);
CREATE INDEX idx_clients_razao_social ON clients(razao_social);
CREATE INDEX idx_clients_segmento ON clients(segmento);

-- ============================================================
-- Tabela: projects (pipeline de propostas)
-- ============================================================

CREATE TABLE projects (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_code            VARCHAR(20) NOT NULL UNIQUE,
  nome_projeto            VARCHAR(255) NOT NULL,
  client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  contato_responsavel     VARCHAR(255),
  status                  project_status NOT NULL DEFAULT 'lead',
  data_recebimento        DATE,
  prazo_envio_orcamento   DATE,
  data_envio_proposta     DATE,
  valor_proposta          NUMERIC(15, 2),
  tipo_revisao            tipo_revisao,
  observacoes             TEXT,
  created_by              UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_code ON projects(project_code);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_client ON projects(client_id);
CREATE INDEX idx_projects_prazo ON projects(prazo_envio_orcamento);
CREATE INDEX idx_projects_created_by ON projects(created_by);

-- ============================================================
-- Tabela: project_status_history
-- ============================================================

CREATE TABLE project_status_history (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  status_anterior project_status,
  status_novo     project_status NOT NULL,
  changed_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  observacao      TEXT
);

CREATE INDEX idx_status_history_project ON project_status_history(project_id);
CREATE INDEX idx_status_history_changed_at ON project_status_history(changed_at);

-- ============================================================
-- Tabela: revisions
-- ============================================================

CREATE TABLE revisions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  num_revisao     INTEGER NOT NULL,
  data_revisao    DATE,
  tipo_revisao    tipo_revisao NOT NULL,
  motivo_revisao  TEXT,
  novo_valor      NUMERIC(15, 2),
  status_revisao  status_revisao NOT NULL DEFAULT 'pendente',
  observacoes     TEXT,
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, num_revisao)
);

CREATE INDEX idx_revisions_project ON revisions(project_id);
CREATE INDEX idx_revisions_status ON revisions(status_revisao);

-- ============================================================
-- Função: atualiza updated_at automaticamente
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_revisions_updated_at
  BEFORE UPDATE ON revisions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- Função: gera client_code sequencial (CLI-001...)
-- ============================================================

CREATE OR REPLACE FUNCTION generate_client_code()
RETURNS TRIGGER AS $$
BEGIN
  NEW.client_code := 'CLI-' || LPAD(nextval('seq_clientes')::TEXT, 3, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_clients_code
  BEFORE INSERT ON clients
  FOR EACH ROW
  WHEN (NEW.client_code IS NULL OR NEW.client_code = '')
  EXECUTE FUNCTION generate_client_code();

-- ============================================================
-- Função: gera project_code sequencial (EQ-001...)
-- ============================================================

CREATE OR REPLACE FUNCTION generate_project_code()
RETURNS TRIGGER AS $$
BEGIN
  NEW.project_code := 'EQ-' || LPAD(nextval('seq_projetos')::TEXT, 3, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_projects_code
  BEFORE INSERT ON projects
  FOR EACH ROW
  WHEN (NEW.project_code IS NULL OR NEW.project_code = '')
  EXECUTE FUNCTION generate_project_code();

-- ============================================================
-- Função: conta revisões e atualiza campo num_revisoes em projects
-- (mantido via view calculada no backend)
-- ============================================================

-- View auxiliar: projetos com contagens calculadas
CREATE OR REPLACE VIEW vw_projects AS
SELECT
  p.*,
  c.razao_social AS client_razao_social,
  c.nome_fantasia AS client_nome_fantasia,
  c.cnpj AS client_cnpj,
  c.segmento AS client_segmento,
  u.name AS created_by_name,
  COUNT(r.id) AS num_revisoes,
  CASE WHEN COUNT(r.id) > 0 THEN TRUE ELSE FALSE END AS possui_revisao,
  CASE
    WHEN p.prazo_envio_orcamento IS NOT NULL
    THEN (p.prazo_envio_orcamento - CURRENT_DATE)
    ELSE NULL
  END AS dias_restantes_prazo,
  CASE
    WHEN p.data_envio_proposta IS NOT NULL
    THEN (CURRENT_DATE - p.data_envio_proposta)
    ELSE NULL
  END AS dias_desde_envio
FROM projects p
LEFT JOIN clients c ON c.id = p.client_id
LEFT JOIN users u ON u.id = p.created_by
LEFT JOIN revisions r ON r.project_id = p.id
GROUP BY p.id, c.id, u.id;
