#!/bin/sh
set -e

# Aguarda o postgres aceitar conexões (o healthcheck do docker-compose já garante isso,
# mas um retry extra protege contra race conditions na inicialização do schema)
echo "Verificando banco de dados..."
RETRIES=10
until node -e "
  const { Pool } = require('pg');
  const p = new Pool({ connectionString: process.env.DATABASE_URL });
  p.query('SELECT 1').then(() => { p.end(); process.exit(0); }).catch(() => { p.end(); process.exit(1); });
" 2>/dev/null; do
  RETRIES=$((RETRIES - 1))
  if [ $RETRIES -eq 0 ]; then
    echo "Banco indisponível após várias tentativas. Abortando."
    exit 1
  fi
  echo "Banco ainda não disponível. Aguardando 3s..."
  sleep 3
done

echo "Banco disponível. Executando seed se necessário..."
node src/utils/initDb.js

echo "Iniciando servidor de desenvolvimento..."
exec npx nodemon src/index.js
