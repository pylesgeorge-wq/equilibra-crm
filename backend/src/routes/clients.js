const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { search, segmento, cidade, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(`(unaccent(c.razao_social) ILIKE unaccent($${i}) OR unaccent(c.nome_fantasia) ILIKE unaccent($${i}) OR c.cnpj LIKE $${i})`);
      values.push(`%${search}%`);
      i++;
    }
    if (segmento) {
      conditions.push(`c.segmento = $${i++}`);
      values.push(segmento);
    }
    if (cidade) {
      conditions.push(`unaccent(c.cidade) ILIKE unaccent($${i++})`);
      values.push(`%${cidade}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) FROM clients c ${where}`;
    const dataQuery = `
      SELECT c.*, COUNT(p.id) AS total_projetos
      FROM clients c
      LEFT JOIN projects p ON p.client_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY c.razao_social
      LIMIT $${i} OFFSET $${i + 1}
    `;

    const [countRes, dataRes] = await Promise.all([
      pool.query(countQuery, values),
      pool.query(dataQuery, [...values, limit, offset]),
    ]);

    res.json({
      data: dataRes.rows,
      total: parseInt(countRes.rows[0].count),
      page: parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.*, COUNT(p.id) AS total_projetos
       FROM clients c
       LEFT JOIN projects p ON p.client_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Cliente não encontrado' });

    const projects = await pool.query(
      `SELECT id, project_code, nome_projeto, status, data_recebimento,
              prazo_envio_orcamento, valor_proposta, created_at
       FROM projects WHERE client_id = $1 ORDER BY created_at DESC`,
      [req.params.id]
    );

    res.json({ ...rows[0], projects: projects.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

const clientValidation = [
  body('razao_social').trim().notEmpty().withMessage('Razão social obrigatória'),
  body('cnpj').optional({ nullable: true, checkFalsy: true })
    .matches(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/).withMessage('CNPJ inválido (formato: XX.XXX.XXX/XXXX-XX)'),
  body('contato_principal_email').optional({ nullable: true, checkFalsy: true })
    .isEmail().withMessage('E-mail do contato principal inválido'),
  body('contato_secundario_email').optional({ nullable: true, checkFalsy: true })
    .isEmail().withMessage('E-mail do contato secundário inválido'),
];

router.post('/', clientValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const {
    razao_social, nome_fantasia, cnpj, segmento,
    contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
    contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
    cidade, estado, observacoes,
  } = req.body;

  try {
    const { rows } = await pool.query(
      `INSERT INTO clients (
        razao_social, nome_fantasia, cnpj, segmento,
        contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
        contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
        cidade, estado, observacoes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [razao_social, nome_fantasia, cnpj, segmento,
       contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
       contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
       cidade, estado, observacoes]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.put('/:id', clientValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const {
    razao_social, nome_fantasia, cnpj, segmento,
    contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
    contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
    cidade, estado, observacoes,
  } = req.body;

  try {
    const { rows } = await pool.query(
      `UPDATE clients SET
        razao_social=$1, nome_fantasia=$2, cnpj=$3, segmento=$4,
        contato_principal_nome=$5, contato_principal_cargo=$6, contato_principal_telefone=$7, contato_principal_email=$8,
        contato_secundario_nome=$9, contato_secundario_cargo=$10, contato_secundario_telefone=$11, contato_secundario_email=$12,
        cidade=$13, estado=$14, observacoes=$15
      WHERE id = $16
      RETURNING *`,
      [razao_social, nome_fantasia, cnpj, segmento,
       contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
       contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
       cidade, estado, observacoes, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Cliente não encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
