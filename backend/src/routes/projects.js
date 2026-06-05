const express = require('express');
const { body, validationResult } = require('express-validator');
const ExcelJS = require('exceljs');
const pool = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

const STATUS_LABELS = {
  lead: 'Lead',
  proposta_a_enviar: 'Proposta a Enviar',
  proposta_enviada: 'Proposta Enviada',
  negociacao: 'Negociação',
  ganho: 'Ganho',
  perdido: 'Perdido',
  cancelado: 'Cancelado',
  standby: 'Standby',
};

router.get('/', async (req, res) => {
  try {
    const { search, status, client_id, responsavel, date_from, date_to, page = 1, limit = 20, sort = 'created_at', order = 'desc' } = req.query;
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(`(unaccent(p.nome_projeto) ILIKE unaccent($${i}) OR unaccent(c.razao_social) ILIKE unaccent($${i}) OR p.project_code ILIKE $${i})`);
      values.push(`%${search}%`);
      i++;
    }
    if (status) {
      const statuses = status.split(',');
      conditions.push(`p.status = ANY($${i++}::project_status[])`);
      values.push(statuses);
    }
    if (client_id) {
      conditions.push(`p.client_id = $${i++}`);
      values.push(client_id);
    }
    if (responsavel) {
      conditions.push(`unaccent(p.contato_responsavel) ILIKE unaccent($${i++})`);
      values.push(`%${responsavel}%`);
    }
    if (date_from) {
      conditions.push(`p.data_recebimento >= $${i++}`);
      values.push(date_from);
    }
    if (date_to) {
      conditions.push(`p.data_recebimento <= $${i++}`);
      values.push(date_to);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortMap = {
      created_at: 'p.created_at',
      project_code: 'p.project_code',
      nome_projeto: 'p.nome_projeto',
      status: 'p.status',
      prazo_envio_orcamento: 'p.prazo_envio_orcamento',
      valor_proposta: 'p.valor_proposta',
      dias_restantes_prazo: '(p.prazo_envio_orcamento - CURRENT_DATE)',
      client_razao_social: 'c.razao_social',
    };
    const sortExpr = sortMap[sort] || 'p.created_at';
    const orderDir = order === 'asc' ? 'ASC' : 'DESC';

    const countQuery = `
      SELECT COUNT(*) FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      ${where}
    `;
    const dataQuery = `
      SELECT
        p.id, p.project_code, p.nome_projeto, p.contato_responsavel, p.status,
        p.data_recebimento, p.prazo_envio_orcamento, p.data_envio_proposta,
        p.valor_proposta, p.tipo_revisao, p.observacoes, p.created_at, p.updated_at,
        c.id AS client_id, c.razao_social AS client_razao_social, c.nome_fantasia AS client_nome_fantasia,
        u.name AS created_by_name,
        COUNT(r.id) AS num_revisoes,
        CASE WHEN COUNT(r.id) > 0 THEN true ELSE false END AS possui_revisao,
        CASE WHEN p.prazo_envio_orcamento IS NOT NULL
          THEN (p.prazo_envio_orcamento - CURRENT_DATE) ELSE NULL END AS dias_restantes_prazo,
        CASE WHEN p.data_envio_proposta IS NOT NULL
          THEN (CURRENT_DATE - p.data_envio_proposta) ELSE NULL END AS dias_desde_envio
      FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      LEFT JOIN users u ON u.id = p.created_by
      LEFT JOIN revisions r ON r.project_id = p.id
      ${where}
      GROUP BY p.id, c.id, u.id
      ORDER BY ${sortExpr} ${orderDir} NULLS LAST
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

router.get('/export', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.project_code AS "Código", p.nome_projeto AS "Projeto",
        c.razao_social AS "Cliente", p.contato_responsavel AS "Responsável",
        p.status AS "Status",
        TO_CHAR(p.data_recebimento, 'DD/MM/YYYY') AS "Recebimento",
        TO_CHAR(p.prazo_envio_orcamento, 'DD/MM/YYYY') AS "Prazo Envio",
        TO_CHAR(p.data_envio_proposta, 'DD/MM/YYYY') AS "Data Envio Proposta",
        p.valor_proposta AS "Valor (R$)",
        CASE WHEN COUNT(r.id) > 0 THEN 'Sim' ELSE 'Não' END AS "Possui Revisão",
        COUNT(r.id) AS "Nº Revisões",
        p.observacoes AS "Observações"
      FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      LEFT JOIN revisions r ON r.project_id = p.id
      GROUP BY p.id, c.id
      ORDER BY p.project_code
    `);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Pipeline de Propostas');

    if (rows.length > 0) {
      sheet.columns = Object.keys(rows[0]).map(key => ({ header: key, key, width: 20 }));

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A365D' } };
      headerRow.alignment = { horizontal: 'center' };

      rows.forEach(row => {
        const r = sheet.addRow(row);
        const status = row['Status'];
        let fill;
        if (status === 'ganho') fill = 'FFD4EDDA';
        else if (status === 'perdido' || status === 'cancelado') fill = 'FFF8D7DA';
        else if (status === 'negociacao') fill = 'FFCCE5FF';
        else if (status === 'standby') fill = 'FFFFF3CD';
        if (fill) r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
        // Traduz status
        r.getCell('Status').value = STATUS_LABELS[status] || status;
        // Moeda
        if (row['Valor (R$)']) {
          r.getCell('Valor (R$)').numFmt = 'R$ #,##0.00';
        }
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=pipeline-equilibra.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao gerar exportação' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        p.*,
        c.id AS client_id, c.razao_social AS client_razao_social, c.nome_fantasia AS client_nome_fantasia,
        c.cnpj AS client_cnpj, c.segmento AS client_segmento,
        u.name AS created_by_name,
        COUNT(r.id) AS num_revisoes,
        CASE WHEN COUNT(r.id) > 0 THEN true ELSE false END AS possui_revisao,
        CASE WHEN p.prazo_envio_orcamento IS NOT NULL
          THEN (p.prazo_envio_orcamento - CURRENT_DATE) ELSE NULL END AS dias_restantes_prazo,
        CASE WHEN p.data_envio_proposta IS NOT NULL
          THEN (CURRENT_DATE - p.data_envio_proposta) ELSE NULL END AS dias_desde_envio
      FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      LEFT JOIN users u ON u.id = p.created_by
      LEFT JOIN revisions r ON r.project_id = p.id
      WHERE p.id = $1
      GROUP BY p.id, c.id, u.id
    `, [req.params.id]);

    if (!rows[0]) return res.status(404).json({ error: 'Projeto não encontrado' });

    const [history, revisions] = await Promise.all([
      pool.query(`
        SELECT h.*, u.name AS changed_by_name
        FROM project_status_history h
        LEFT JOIN users u ON u.id = h.changed_by
        WHERE h.project_id = $1
        ORDER BY h.changed_at DESC
      `, [req.params.id]),
      pool.query(
        'SELECT * FROM revisions WHERE project_id = $1 ORDER BY num_revisao',
        [req.params.id]
      ),
    ]);

    res.json({ ...rows[0], status_history: history.rows, revisions: revisions.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

const projectValidation = [
  body('nome_projeto').trim().notEmpty().withMessage('Nome do projeto obrigatório'),
  body('client_id').isUUID().withMessage('Cliente inválido'),
  body('status').isIn(['lead','proposta_a_enviar','proposta_enviada','negociacao','ganho','perdido','cancelado','standby'])
    .withMessage('Status inválido'),
  body('valor_proposta').optional({ nullable: true, checkFalsy: true }).isNumeric().withMessage('Valor inválido'),
];

router.post('/', projectValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const {
    nome_projeto, client_id, contato_responsavel, status,
    data_recebimento, prazo_envio_orcamento, data_envio_proposta,
    valor_proposta, tipo_revisao, observacoes,
  } = req.body;

  const dbClient = await pool.connect();
  try {
    await dbClient.query('BEGIN');
    const { rows } = await dbClient.query(
      `INSERT INTO projects (nome_projeto, client_id, contato_responsavel, status,
        data_recebimento, prazo_envio_orcamento, data_envio_proposta,
        valor_proposta, tipo_revisao, observacoes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [nome_projeto, client_id, contato_responsavel, status || 'lead',
       data_recebimento || null, prazo_envio_orcamento || null, data_envio_proposta || null,
       valor_proposta || null, tipo_revisao || null, observacoes, req.user.id]
    );
    await dbClient.query(
      `INSERT INTO project_status_history (project_id, status_anterior, status_novo, changed_by, observacao)
       VALUES ($1, NULL, $2, $3, $4)`,
      [rows[0].id, rows[0].status, req.user.id, 'Cadastro inicial']
    );
    await dbClient.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await dbClient.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    dbClient.release();
  }
});

router.put('/:id', projectValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const {
    nome_projeto, client_id, contato_responsavel, status,
    data_recebimento, prazo_envio_orcamento, data_envio_proposta,
    valor_proposta, tipo_revisao, observacoes,
  } = req.body;

  const dbClient = await pool.connect();
  try {
    await dbClient.query('BEGIN');

    const current = await dbClient.query('SELECT status FROM projects WHERE id = $1', [req.params.id]);
    if (!current.rows[0]) {
      await dbClient.query('ROLLBACK');
      return res.status(404).json({ error: 'Projeto não encontrado' });
    }
    const oldStatus = current.rows[0].status;

    const { rows } = await dbClient.query(
      `UPDATE projects SET
        nome_projeto=$1, client_id=$2, contato_responsavel=$3, status=$4,
        data_recebimento=$5, prazo_envio_orcamento=$6, data_envio_proposta=$7,
        valor_proposta=$8, tipo_revisao=$9, observacoes=$10
       WHERE id = $11
       RETURNING *`,
      [nome_projeto, client_id, contato_responsavel, status,
       data_recebimento || null, prazo_envio_orcamento || null, data_envio_proposta || null,
       valor_proposta || null, tipo_revisao || null, observacoes, req.params.id]
    );

    if (oldStatus !== status) {
      await dbClient.query(
        `INSERT INTO project_status_history (project_id, status_anterior, status_novo, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [req.params.id, oldStatus, status, req.user.id]
      );
    }

    await dbClient.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await dbClient.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  } finally {
    dbClient.release();
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Projeto não encontrado' });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
