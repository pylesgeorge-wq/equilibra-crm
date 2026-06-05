// Seed de dados de exemplo para o banco Supabase
// Uso: DATABASE_URL="..." node scripts/seed.js
// Ou copie o DATABASE_URL no arquivo .env.local e execute: npm run seed
require('dotenv').config({ path: '.env.local' });
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function seed() {
  const client = await pool.connect();
  try {
    const check = await client.query('SELECT COUNT(*) FROM users');
    if (parseInt(check.rows[0].count) > 0) {
      console.log('Banco já possui dados. Execute com --force para recriar.');
      if (!process.argv.includes('--force')) return;
      console.log('--force detectado. Limpando dados existentes...');
      await client.query('DELETE FROM revisions');
      await client.query('DELETE FROM project_status_history');
      await client.query('DELETE FROM projects');
      await client.query('DELETE FROM clients');
      await client.query('DELETE FROM users');
      await client.query("SELECT setval('seq_clientes', 1, false)");
      await client.query("SELECT setval('seq_projetos', 1, false)");
    }

    const hash = await bcrypt.hash('Equilibra@2024', 10);
    console.log('Inserindo usuários...');
    await client.query(`
      INSERT INTO users (id, name, email, password_hash, role, active) VALUES
      ('a1b2c3d4-0001-0001-0001-000000000001','Admin Equilibra','admin@equilibra.eng.br',$1,'admin',true),
      ('a1b2c3d4-0001-0001-0001-000000000002','Carlos Mendes','carlos@equilibra.eng.br',$1,'colaborador',true),
      ('a1b2c3d4-0001-0001-0001-000000000003','Ana Paula Lima','ana@equilibra.eng.br',$1,'colaborador',true)
    `, [hash]);

    console.log('Inserindo clientes...');
    await client.query(`
      INSERT INTO clients (id,client_code,razao_social,nome_fantasia,cnpj,segmento,
        contato_principal_nome,contato_principal_cargo,contato_principal_telefone,contato_principal_email,
        cidade,estado,observacoes) VALUES
      ('b1b2c3d4-0001-0001-0001-000000000001','CLI-001','Construtora Horizonte S.A.','Horizonte','12.345.678/0001-90','construcao_civil','Fernando Costa','Diretor de Engenharia','(31) 99812-3456','f.costa@horizonte.com.br','Belo Horizonte','MG','Cliente parceiro desde 2019.'),
      ('b1b2c3d4-0001-0001-0001-000000000002','CLI-002','Vale Mineração Ltda.','Vale Mineração','98.765.432/0001-10','mineracao','Patrícia Alves','Gerente de Projetos','(31) 3333-4444','p.alves@valemineracao.com.br','Itabira','MG',null),
      ('b1b2c3d4-0001-0001-0001-000000000003','CLI-003','Petro Indústria e Comércio S.A.','PetroInd','11.222.333/0001-44','oleo_e_gas','Ricardo Lopes','Engenheiro Responsável','(21) 98765-1234','r.lopes@petroind.com.br','Rio de Janeiro','RJ',null),
      ('b1b2c3d4-0001-0001-0001-000000000004','CLI-004','Agro São Bento Agropecuária Ltda.','Agro São Bento','55.666.777/0001-88','agronegocio','José Antônio Borges','Proprietário','(34) 99888-7654','jose@agrosb.com.br','Uberlândia','MG',null),
      ('b1b2c3d4-0001-0001-0001-000000000005','CLI-005','Infralog Logística e Transportes S.A.','Infralog','33.444.555/0001-22','infraestrutura','Beatriz Santos','Diretora Comercial','(11) 94567-8901','b.santos@infralog.com.br','São Paulo','SP','Alto potencial.'),
      ('b1b2c3d4-0001-0001-0001-000000000006','CLI-006','Shopping Paraíso Empreendimentos','Shopping Paraíso','77.888.999/0001-33','comercial','Luiz Henrique Faria','Gerente de Obras','(11) 92345-6789','lh.faria@shoppingparaiso.com.br','Campinas','SP',null)
    `);
    await client.query("SELECT setval('seq_clientes', 6)");

    console.log('Inserindo projetos...');
    await client.query(`
      INSERT INTO projects (id,project_code,nome_projeto,client_id,contato_responsavel,status,
        data_recebimento,prazo_envio_orcamento,data_envio_proposta,valor_proposta,observacoes,created_by) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000001','EQ-001','Estrutura Metálica — Galpão Industrial','b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','ganho','2026-01-10','2026-01-20','2026-01-19',185000.00,'Contrato assinado.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000002','EQ-002','Fundações Profundas — Plataforma Industrial','b1b2c3d4-0001-0001-0001-000000000003','Ricardo Lopes','ganho','2026-01-15','2026-01-30','2026-01-28',420000.00,'Revisão aprovada.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000003','EQ-003','Estrutura de Concreto — Centro de Distribuição','b1b2c3d4-0001-0001-0001-000000000005','Beatriz Santos','negociacao','2026-02-05','2026-02-20','2026-02-18',650000.00,'Aguardando desconto.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000004','EQ-004','Reforço Estrutural — Galpão Existente','b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','negociacao','2026-03-01','2026-03-15','2026-03-14',95000.00,'Revisão em andamento.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000005','EQ-005','Fundações Rasa — Armazém Graneleiro','b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','proposta_enviada','2026-04-10','2026-04-25','2026-04-23',112000.00,'Aguardando retorno.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000006','EQ-006','Projeto Estrutural — Torre Comercial','b1b2c3d4-0001-0001-0001-000000000006','Luiz Henrique Faria','proposta_enviada','2026-04-20','2026-05-10','2026-05-08',890000.00,'Grande porte.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000007','EQ-007','Infraestrutura Mineroduto — Trecho Norte','b1b2c3d4-0001-0001-0001-000000000002','Patrícia Alves','proposta_a_enviar','2026-05-20',CURRENT_DATE+2,null,null,'Prazo crítico!','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000008','EQ-008','Estrutura Metálica — Cobertura Pátio','b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','proposta_a_enviar','2026-05-22',CURRENT_DATE+5,null,null,'Aguardando dados.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000009','EQ-009','Fundações Drenagem — Complexo Logístico','b1b2c3d4-0001-0001-0001-000000000005','Thiago Ramos','proposta_a_enviar','2026-05-24',CURRENT_DATE+7,null,null,'Visita realizada.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000010','EQ-010','Consultoria Estrutural — Edificação Comercial','b1b2c3d4-0001-0001-0001-000000000006','Luiz Henrique Faria','lead','2026-05-26',null,null,null,'Reunião agendada.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000011','EQ-011','Ponte Passagem de Gado','b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','perdido','2026-02-15','2026-03-01','2026-02-28',58000.00,'Perdeu para concorrente.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000012','EQ-012','Reforço de Pilares — Indústria Química','b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','cancelado','2026-03-10','2026-03-25','2026-03-22',210000.00,'Cancelado por cliente.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000013','EQ-013','Silo de Grãos — Unidade 2','b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','standby','2026-04-01','2026-04-20','2026-04-18',175000.00,'Licenciamento ambiental.','a1b2c3d4-0001-0001-0001-000000000003')
    `);
    await client.query("SELECT setval('seq_projetos', 13)");

    console.log('Inserindo histórico e revisões...');
    await client.query(`
      INSERT INTO project_status_history (project_id,status_anterior,status_novo,changed_by,changed_at) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000001',null,'lead','a1b2c3d4-0001-0001-0001-000000000002','2026-01-10 09:00:00'),
      ('c1b2c3d4-0001-0001-0001-000000000001','lead','proposta_a_enviar','a1b2c3d4-0001-0001-0001-000000000002','2026-01-10 14:00:00'),
      ('c1b2c3d4-0001-0001-0001-000000000001','proposta_a_enviar','proposta_enviada','a1b2c3d4-0001-0001-0001-000000000002','2026-01-19 10:00:00'),
      ('c1b2c3d4-0001-0001-0001-000000000001','proposta_enviada','negociacao','a1b2c3d4-0001-0001-0001-000000000002','2026-01-25 11:00:00'),
      ('c1b2c3d4-0001-0001-0001-000000000001','negociacao','ganho','a1b2c3d4-0001-0001-0001-000000000002','2026-02-01 16:00:00')
    `);
    await client.query(`
      INSERT INTO revisions (project_id,num_revisao,data_revisao,tipo_revisao,motivo_revisao,novo_valor,status_revisao,created_by) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000002',1,'2026-02-01','orcamento','Redução no quantitativo de estacas.',420000.00,'aprovada','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000004',1,'2026-03-18','escopo_tecnico','Ampliação para cobertura metálica.',118000.00,'em_andamento','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000004',2,'2026-04-05','ambos','Ajuste de valores.',125000.00,'pendente','a1b2c3d4-0001-0001-0001-000000000002')
    `);

    console.log('\n✅ Seed concluído!');
    console.log('   admin@equilibra.eng.br  /  Equilibra@2024');
    console.log('   carlos@equilibra.eng.br /  Equilibra@2024');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(err => { console.error(err); process.exit(1); });
