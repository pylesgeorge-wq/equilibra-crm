// Inicializa seed de dados de exemplo (a migration já foi executada pelo postgres initdb.d)
// Seguro para rodar múltiplas vezes — verifica se já existe dados antes de inserir
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function seedIfEmpty() {
  const client = await pool.connect();
  try {
    // Verifica se já existem usuários
    const check = await client.query('SELECT COUNT(*) FROM users');
    if (parseInt(check.rows[0].count) > 0) {
      console.log('Banco já possui dados. Seed ignorado.');
      return;
    }

    console.log('Inserindo dados de exemplo...');
    const hash = await bcrypt.hash('Equilibra@2024', 10);

    await client.query('BEGIN');

    // Usuários
    await client.query(`
      INSERT INTO users (id, name, email, password_hash, role, active) VALUES
        ('a1b2c3d4-0001-0001-0001-000000000001', 'Admin Equilibra',  'admin@equilibra.eng.br',   $1, 'admin',       TRUE),
        ('a1b2c3d4-0001-0001-0001-000000000002', 'Carlos Mendes',    'carlos@equilibra.eng.br',  $1, 'colaborador', TRUE),
        ('a1b2c3d4-0001-0001-0001-000000000003', 'Ana Paula Lima',   'ana@equilibra.eng.br',     $1, 'colaborador', TRUE),
        ('a1b2c3d4-0001-0001-0001-000000000004', 'Roberto Silva',    'roberto@equilibra.eng.br', $1, 'colaborador', FALSE)
    `, [hash]);

    // Clientes
    await client.query(`
      INSERT INTO clients (id, client_code, razao_social, nome_fantasia, cnpj, segmento,
        contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
        contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
        cidade, estado, observacoes) VALUES
      ('b1b2c3d4-0001-0001-0001-000000000001','CLI-001','Construtora Horizonte S.A.','Horizonte',
       '12.345.678/0001-90','construcao_civil',
       'Fernando Costa','Diretor de Engenharia','(31) 99812-3456','f.costa@horizonte.com.br',
       'Mariana Teixeira','Coordenadora de Projetos','(31) 99712-4567','m.teixeira@horizonte.com.br',
       'Belo Horizonte','MG','Cliente parceiro desde 2019. Prioridade alta.'),
      ('b1b2c3d4-0001-0001-0001-000000000002','CLI-002','Vale Mineração Ltda.','Vale Mineração',
       '98.765.432/0001-10','mineracao',
       'Patrícia Alves','Gerente de Projetos','(31) 3333-4444','p.alves@valemineracao.com.br',
       NULL,NULL,NULL,NULL,'Itabira','MG','Grandes projetos de infraestrutura. Prazos apertados.'),
      ('b1b2c3d4-0001-0001-0001-000000000003','CLI-003','Petro Indústria e Comércio S.A.','PetroInd',
       '11.222.333/0001-44','oleo_e_gas',
       'Ricardo Lopes','Engenheiro Responsável','(21) 98765-1234','r.lopes@petroind.com.br',
       'Simone Carvalho','Assistente Comercial','(21) 97654-2345','s.carvalho@petroind.com.br',
       'Rio de Janeiro','RJ','Projetos de fundações para plataformas.'),
      ('b1b2c3d4-0001-0001-0001-000000000004','CLI-004','Agro São Bento Agropecuária Ltda.','Agro São Bento',
       '55.666.777/0001-88','agronegocio',
       'José Antônio Borges','Proprietário','(34) 99888-7654','jose@agrosb.com.br',
       NULL,NULL,NULL,NULL,'Uberlândia','MG','Galpões e silos. Bom relacionamento.'),
      ('b1b2c3d4-0001-0001-0001-000000000005','CLI-005','Infralog Logística e Transportes S.A.','Infralog',
       '33.444.555/0001-22','infraestrutura',
       'Beatriz Santos','Diretora Comercial','(11) 94567-8901','b.santos@infralog.com.br',
       'Thiago Ramos','Gerente de Expansão','(11) 93456-7890','t.ramos@infralog.com.br',
       'São Paulo','SP','Centro de distribuição em expansão. Alto potencial.'),
      ('b1b2c3d4-0001-0001-0001-000000000006','CLI-006','Shopping Paraíso Empreendimentos','Shopping Paraíso',
       '77.888.999/0001-33','comercial',
       'Luiz Henrique Faria','Gerente de Obras','(11) 92345-6789','lh.faria@shoppingparaiso.com.br',
       NULL,NULL,NULL,NULL,'Campinas','SP',NULL)
    `);
    await client.query(`SELECT setval('seq_clientes', 6)`);

    // Projetos
    await client.query(`
      INSERT INTO projects (id, project_code, nome_projeto, client_id, contato_responsavel, status,
        data_recebimento, prazo_envio_orcamento, data_envio_proposta, valor_proposta,
        tipo_revisao, observacoes, created_by) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000001','EQ-001','Estrutura Metálica — Galpão Industrial',
       'b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','ganho',
       '2026-01-10','2026-01-20','2026-01-19',185000.00,
       NULL,'Contrato assinado. Início das obras em março/2026.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000002','EQ-002','Fundações Profundas — Plataforma Industrial',
       'b1b2c3d4-0001-0001-0001-000000000003','Ricardo Lopes','ganho',
       '2026-01-15','2026-01-30','2026-01-28',420000.00,
       'orcamento','Revisão de orçamento solicitada pelo cliente. Aprovada em 02/02/2026.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000003','EQ-003','Estrutura de Concreto — Centro de Distribuição',
       'b1b2c3d4-0001-0001-0001-000000000005','Beatriz Santos','negociacao',
       '2026-02-05','2026-02-20','2026-02-18',650000.00,
       NULL,'Cliente pediu desconto de 8%. Aguardando aprovação da diretoria.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000004','EQ-004','Reforço Estrutural — Galpão Existente',
       'b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','negociacao',
       '2026-03-01','2026-03-15','2026-03-14',95000.00,
       'escopo_tecnico','Solicitou ampliação do escopo para incluir cobertura. Revisão em andamento.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000005','EQ-005','Fundações Rasa — Armazém Graneleiro',
       'b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','proposta_enviada',
       '2026-04-10','2026-04-25','2026-04-23',112000.00,
       NULL,'Proposta enviada. Aguardando retorno do cliente.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000006','EQ-006','Projeto Estrutural — Torre Comercial',
       'b1b2c3d4-0001-0001-0001-000000000006','Luiz Henrique Faria','proposta_enviada',
       '2026-04-20','2026-05-10','2026-05-08',890000.00,
       NULL,'Projeto de grande porte. Cliente muito exigente.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000007','EQ-007','Infraestrutura Mineroduto — Trecho Norte',
       'b1b2c3d4-0001-0001-0001-000000000002','Patrícia Alves','proposta_a_enviar',
       '2026-05-20', CURRENT_DATE + 2, NULL, NULL,
       NULL,'Prazo crítico! Equipe técnica finalizando memorial.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000008','EQ-008','Estrutura Metálica — Cobertura Pátio',
       'b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','proposta_a_enviar',
       '2026-05-22', CURRENT_DATE + 5, NULL, NULL,
       NULL,'Aguardando dados de carga do cliente.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000009','EQ-009','Fundações Drenagem — Complexo Logístico',
       'b1b2c3d4-0001-0001-0001-000000000005','Thiago Ramos','proposta_a_enviar',
       '2026-05-24', CURRENT_DATE + 7, NULL, NULL,
       NULL,'Visita técnica ao local realizada em 23/05/2026.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000010','EQ-010','Consultoria Estrutural — Edificação Comercial',
       'b1b2c3d4-0001-0001-0001-000000000006','Luiz Henrique Faria','lead',
       '2026-05-26', NULL, NULL, NULL,
       NULL,'Contato inicial via telefone. Reunião agendada para 30/05/2026.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000011','EQ-011','Ponte Passagem de Gado',
       'b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','perdido',
       '2026-02-15','2026-03-01','2026-02-28',58000.00,
       NULL,'Cliente optou por concorrente com preço menor.','a1b2c3d4-0001-0001-0001-000000000003'),
      ('c1b2c3d4-0001-0001-0001-000000000012','EQ-012','Reforço de Pilares — Indústria Química',
       'b1b2c3d4-0001-0001-0001-000000000001','Fernando Costa','cancelado',
       '2026-03-10','2026-03-25','2026-03-22',210000.00,
       NULL,'Cliente cancelou projeto por corte de orçamento interno.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000013','EQ-013','Silo de Grãos — Unidade 2',
       'b1b2c3d4-0001-0001-0001-000000000004','José Antônio Borges','standby',
       '2026-04-01','2026-04-20','2026-04-18',175000.00,
       NULL,'Projeto pausado por questões de licenciamento. Retorno previsto para Q3/2026.','a1b2c3d4-0001-0001-0001-000000000003')
    `);
    await client.query(`SELECT setval('seq_projetos', 13)`);

    // Histórico de status
    await client.query(`
      INSERT INTO project_status_history (project_id, status_anterior, status_novo, changed_by, changed_at, observacao) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000001',NULL,'lead','a1b2c3d4-0001-0001-0001-000000000002','2026-01-10 09:00:00','Cadastro inicial'),
      ('c1b2c3d4-0001-0001-0001-000000000001','lead','proposta_a_enviar','a1b2c3d4-0001-0001-0001-000000000002','2026-01-10 14:00:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000001','proposta_a_enviar','proposta_enviada','a1b2c3d4-0001-0001-0001-000000000002','2026-01-19 10:00:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000001','proposta_enviada','negociacao','a1b2c3d4-0001-0001-0001-000000000002','2026-01-25 11:00:00','Cliente pediu ajuste no prazo de entrega'),
      ('c1b2c3d4-0001-0001-0001-000000000001','negociacao','ganho','a1b2c3d4-0001-0001-0001-000000000002','2026-02-01 16:00:00','Contrato assinado'),
      ('c1b2c3d4-0001-0001-0001-000000000002',NULL,'lead','a1b2c3d4-0001-0001-0001-000000000002','2026-01-15 09:00:00','Cadastro inicial'),
      ('c1b2c3d4-0001-0001-0001-000000000002','lead','proposta_a_enviar','a1b2c3d4-0001-0001-0001-000000000002','2026-01-15 09:30:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000002','proposta_a_enviar','proposta_enviada','a1b2c3d4-0001-0001-0001-000000000002','2026-01-28 17:00:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000002','proposta_enviada','ganho','a1b2c3d4-0001-0001-0001-000000000002','2026-02-05 10:00:00','Cliente aceitou revisão do orçamento'),
      ('c1b2c3d4-0001-0001-0001-000000000007',NULL,'lead','a1b2c3d4-0001-0001-0001-000000000002',NOW(),'Cadastro inicial'),
      ('c1b2c3d4-0001-0001-0001-000000000007','lead','proposta_a_enviar','a1b2c3d4-0001-0001-0001-000000000002',NOW(),NULL),
      ('c1b2c3d4-0001-0001-0001-000000000011',NULL,'lead','a1b2c3d4-0001-0001-0001-000000000003','2026-02-15 09:00:00','Cadastro inicial'),
      ('c1b2c3d4-0001-0001-0001-000000000011','lead','proposta_a_enviar','a1b2c3d4-0001-0001-0001-000000000003','2026-02-15 09:30:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000011','proposta_a_enviar','proposta_enviada','a1b2c3d4-0001-0001-0001-000000000003','2026-02-28 15:00:00',NULL),
      ('c1b2c3d4-0001-0001-0001-000000000011','proposta_enviada','perdido','a1b2c3d4-0001-0001-0001-000000000003','2026-03-10 11:00:00','Perda para concorrente')
    `);

    // Revisões
    await client.query(`
      INSERT INTO revisions (project_id, num_revisao, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes, created_by) VALUES
      ('c1b2c3d4-0001-0001-0001-000000000002',1,'2026-02-01','orcamento',
       'Cliente solicitou redução no quantitativo de estacas após revisão de sondagem.',
       420000.00,'aprovada','Novo valor inclui alteração de 180 para 162 estacas.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000004',1,'2026-03-18','escopo_tecnico',
       'Cliente solicitou ampliação do escopo para incluir projeto de cobertura metálica.',
       118000.00,'em_andamento','Equipe técnica analisando viabilidade.','a1b2c3d4-0001-0001-0001-000000000002'),
      ('c1b2c3d4-0001-0001-0001-000000000004',2,'2026-04-05','ambos',
       'Ajuste de valores após definição do escopo ampliado.',
       125000.00,'pendente','Aguardando aprovação do cliente.','a1b2c3d4-0001-0001-0001-000000000002')
    `);

    await client.query('COMMIT');
    console.log('Seed concluído com sucesso!');
    console.log('\nCredenciais de acesso:');
    console.log('  Admin:       admin@equilibra.eng.br / Equilibra@2024');
    console.log('  Colaborador: carlos@equilibra.eng.br / Equilibra@2024');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Erro no seed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

async function main() {
  try {
    await seedIfEmpty();
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
