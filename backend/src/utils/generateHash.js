// Utilitário para gerar hash de senha e atualizar o seed
// Uso: node src/utils/generateHash.js <senha>
require('dotenv').config();
const bcrypt = require('bcryptjs');

const password = process.argv[2] || 'Equilibra@2024';
bcrypt.hash(password, 10).then(hash => {
  console.log(`Hash para "${password}":`);
  console.log(hash);
  process.exit(0);
});
