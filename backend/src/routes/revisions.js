const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { project_id, status_revisao, tipo_revisao, page = 1, limit = 20 } = req.query;
    const conditions = [];
    const values = [];
    let i = 1;

    if (project_id) { conditions.push(`r.project_id = $${i++}`); values.push(project_id); }
    if (status_revisao) { conditions.push(`r.status_revisao = $${i++}`); values.push(status_revisao); }
    if (tipo_revisao) { conditions.push(`r.tipo_revisao = $${i++}`); values.push(tipo_revisao); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const [countRes, dataRes] = await Promise.all([
      pool.query(`SELECT COUNT(*) FROM revisions r ${where}`, values),
      pool.query(`
        SELECT r.*, p.project_code, p.nome_projeto, p.valor_proposta AS valor_original,
               c.razao_social AS client_razao_social, u.name AS created_by_name
        FROM revisions r
        LEFT JOIN projects p ON p.id = r.project_id
        LEFT JOIN clients c ON c.id = p.client_id
        LEFT JOIN users u ON u.id = r.created_by
        ${where}
        ORDER BY r.created_at DESC
        LIMIT $${i} OFFSET $${i + 1}
      `, [...values, limit, offset]),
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
    const { rows } = await pool.query(`
      SELECT r.*, p.project_code, p.nome_projeto, p.valor_proposta AS valor_original,
             c.razao_social AS client_razao_social
      FROM revisions r
      LEFT JOIN projects p ON p.id = r.project_id
      LEFT JOIN clients c ON c.id = p.client_id
      WHERE r.id = $1
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Revisão não encontrada' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

const revisionValidation = [
  body('project_id').isUUID().withMessage('Projeto inválido'),
  body('tipo_revisao').isIn(['orcamento', 'escopo_tecnico', 'ambos']).withMessage('Tipo de revisão inválido'),
  body('status_revisao').optional().isIn(['pendente', 'em_andamento', 'enviada', 'aprovada']).withMessage('Status inválido'),
  body('novo_valor').optional({ nullable: true, checkFalsy: true }).isNumeric().withMessage('Valor inválido'),
];

router.post('/', revisionValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { project_id, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes } = req.body;

  try {
    const countRes = await pool.query(
      'SELECT COALESCE(MAX(num_revisao), 0) + 1 AS next_num FROM revisions WHERE project_id = $1',
      [project_id]
    );
    const num_revisao = countRes.rows[0].next_num;

    const { rows } = await pool.query(
      `INSERT INTO revisions (project_id, num_revisao, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [project_id, num_revisao, data_revisao || null, tipo_revisao, motivo_revisao,
       novo_valor || null, status_revisao || 'pendente', observacoes, req.user.id]
    );

    await pool.query(
      `UPDATE projects SET tipo_revisao = $1 WHERE id = $2`,
      [tipo_revisao, project_id]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.put('/:id', revisionValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { project_id, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes } = req.body;

  try {
    const { rows } = await pool.query(
      `UPDATE revisions SET
        project_id=$1, data_revisao=$2, tipo_revisao=$3, motivo_revisao=$4,
        novo_valor=$5, status_revisao=$6, observacoes=$7
       WHERE id = $8
       RETURNING *`,
      [project_id, data_revisao || null, tipo_revisao, motivo_revisao,
       novo_valor || null, status_revisao || 'pendente', observacoes, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Revisão não encontrada' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM revisions WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Revisão não encontrada' });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
