const express = require('express');
const pool = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (_req, res) => {
  try {
    const [kpiRes, alertsRes, byStatusRes, monthlyRes] = await Promise.all([
      // KPIs
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'lead') AS lead,
          COUNT(*) FILTER (WHERE status = 'proposta_a_enviar') AS proposta_a_enviar,
          COUNT(*) FILTER (WHERE status = 'proposta_enviada') AS proposta_enviada,
          COUNT(*) FILTER (WHERE status = 'negociacao') AS negociacao,
          COUNT(*) FILTER (WHERE status = 'ganho') AS ganho,
          COUNT(*) FILTER (WHERE status = 'perdido') AS perdido,
          COUNT(*) FILTER (WHERE status = 'cancelado') AS cancelado,
          COUNT(*) FILTER (WHERE status = 'standby') AS standby,
          COUNT(*) FILTER (
            WHERE status = 'proposta_enviada'
            AND DATE_TRUNC('month', data_envio_proposta) = DATE_TRUNC('month', CURRENT_DATE)
          ) AS enviadas_mes,
          COUNT(*) FILTER (
            WHERE status = 'ganho'
            AND DATE_TRUNC('month', updated_at) = DATE_TRUNC('month', CURRENT_DATE)
          ) AS ganhos_mes,
          COALESCE(SUM(valor_proposta) FILTER (WHERE status = 'negociacao'), 0) AS valor_negociacao,
          COALESCE(SUM(valor_proposta) FILTER (
            WHERE status = 'ganho'
            AND DATE_TRUNC('month', updated_at) = DATE_TRUNC('month', CURRENT_DATE)
          ), 0) AS valor_ganho_mes,
          CASE
            WHEN COUNT(*) FILTER (WHERE status IN ('proposta_enviada','negociacao','ganho','perdido','cancelado')) > 0
            THEN ROUND(
              100.0 * COUNT(*) FILTER (WHERE status = 'ganho') /
              NULLIF(COUNT(*) FILTER (WHERE status IN ('proposta_enviada','negociacao','ganho','perdido','cancelado')), 0)
            , 1)
            ELSE 0
          END AS taxa_conversao
        FROM projects
      `),
      // Alertas de prazo
      pool.query(`
        SELECT
          p.id, p.project_code, p.nome_projeto,
          c.razao_social AS client_razao_social,
          p.prazo_envio_orcamento,
          (p.prazo_envio_orcamento - CURRENT_DATE) AS dias_restantes
        FROM projects p
        LEFT JOIN clients c ON c.id = p.client_id
        WHERE p.status IN ('lead', 'proposta_a_enviar')
          AND p.prazo_envio_orcamento IS NOT NULL
          AND p.prazo_envio_orcamento >= CURRENT_DATE
          AND (p.prazo_envio_orcamento - CURRENT_DATE) <= 7
        ORDER BY p.prazo_envio_orcamento ASC
      `),
      // Distribuição por status
      pool.query(`
        SELECT status, COUNT(*) AS total
        FROM projects
        GROUP BY status
        ORDER BY total DESC
      `),
      // Propostas criadas vs ganhas por mês (últimos 6 meses)
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', gs.month), 'YYYY-MM') AS mes,
          TO_CHAR(DATE_TRUNC('month', gs.month), 'Mon/YY') AS mes_label,
          COUNT(p.id) FILTER (WHERE p.created_at IS NOT NULL) AS criadas,
          COUNT(p.id) FILTER (WHERE p.status = 'ganho') AS ganhas
        FROM generate_series(
          DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'),
          DATE_TRUNC('month', CURRENT_DATE),
          '1 month'
        ) gs(month)
        LEFT JOIN projects p ON DATE_TRUNC('month', p.created_at) = gs.month
        GROUP BY gs.month
        ORDER BY gs.month ASC
      `),
    ]);

    res.json({
      kpis: kpiRes.rows[0],
      alerts: alertsRes.rows,
      by_status: byStatusRes.rows,
      monthly: monthlyRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
