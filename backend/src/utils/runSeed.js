require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function runSeed() {
  const client = await pool.connect();
  try {
    const seedPath = path.join(__dirname, '../../../database/seeds/001_seed.sql');
    const sql = fs.readFileSync(seedPath, 'utf8');
    console.log('Executando seed...');
    await client.query(sql);
    console.log('Seed executado com sucesso!');
    console.log('\nCredenciais de acesso:');
    console.log('  Admin: admin@equilibra.eng.br / Equilibra@2024');
    console.log('  Colaborador: carlos@equilibra.eng.br / Equilibra@2024');
  } catch (err) {
    console.error('Erro ao executar seed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch(() => process.exit(1));
