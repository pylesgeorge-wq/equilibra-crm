-- Rate limiting para tentativas de login
-- Execute este script no Supabase SQL Editor antes do próximo deploy

CREATE TABLE IF NOT EXISTS login_attempts (
  id        BIGSERIAL PRIMARY KEY,
  ip        TEXT        NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_ip_time
  ON login_attempts (ip, attempted_at);

-- Limpa registros antigos automaticamente (política de retenção de 1 hora)
-- No Supabase, habilitar pg_cron ou executar periodicamente:
-- DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL '1 hour';
