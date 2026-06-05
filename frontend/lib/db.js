import { Pool } from 'pg';

// Singleton — reutiliza o pool entre invocações serverless no mesmo processo
const g = globalThis;

if (!g._pgPool) {
  g._pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
    max: 3,
    idleTimeoutMillis: 30000,
  });
}

export default g._pgPool;
