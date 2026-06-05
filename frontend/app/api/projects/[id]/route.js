import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/apiHelpers';

export async function GET(request, { params }) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { rows } = await pool.query(`
      SELECT p.*,
        c.id AS client_id, c.razao_social AS client_razao_social,
        c.nome_fantasia AS client_nome_fantasia, c.cnpj AS client_cnpj, c.segmento AS client_segmento,
        u.name AS created_by_name,
        COUNT(r.id)::int AS num_revisoes,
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
    `, [params.id]);

    if (!rows[0]) return NextResponse.json({ error: 'Projeto não encontrado' }, { status: 404 });

    const [history, revisions] = await Promise.all([
      pool.query(`
        SELECT h.*, u.name AS changed_by_name
        FROM project_status_history h
        LEFT JOIN users u ON u.id = h.changed_by
        WHERE h.project_id = $1
        ORDER BY h.changed_at DESC
      `, [params.id]),
      pool.query('SELECT * FROM revisions WHERE project_id = $1 ORDER BY num_revisao', [params.id]),
    ]);

    return NextResponse.json({
      ...rows[0],
      status_history: history.rows,
      revisions: revisions.rows,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { error, user } = await requireAuth(request);
  if (error) return error;
  const client = await pool.connect();
  try {
    const body = await request.json();
    const {
      nome_projeto, client_id, contato_responsavel, status,
      data_recebimento, prazo_envio_orcamento, data_envio_proposta,
      valor_proposta, tipo_revisao, observacoes,
    } = body;

    if (!nome_projeto?.trim()) return NextResponse.json({ error: 'Nome do projeto obrigatório' }, { status: 422 });

    await client.query('BEGIN');
    const current = await client.query('SELECT status FROM projects WHERE id = $1', [params.id]);
    if (!current.rows[0]) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Projeto não encontrado' }, { status: 404 });
    }
    const oldStatus = current.rows[0].status;

    const { rows } = await client.query(
      `UPDATE projects SET
        nome_projeto=$1, client_id=$2, contato_responsavel=$3, status=$4,
        data_recebimento=$5, prazo_envio_orcamento=$6, data_envio_proposta=$7,
        valor_proposta=$8, tipo_revisao=$9, observacoes=$10
       WHERE id = $11 RETURNING *`,
      [nome_projeto, client_id, contato_responsavel || null, status,
       data_recebimento || null, prazo_envio_orcamento || null, data_envio_proposta || null,
       valor_proposta || null, tipo_revisao || null, observacoes || null, params.id]
    );

    if (oldStatus !== status) {
      await client.query(
        `INSERT INTO project_status_history (project_id, status_anterior, status_novo, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [params.id, oldStatus, status, user.id]
      );
    }
    await client.query('COMMIT');
    return NextResponse.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  try {
    const { rowCount } = await pool.query('DELETE FROM projects WHERE id = $1', [params.id]);
    if (!rowCount) return NextResponse.json({ error: 'Projeto não encontrado' }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
