import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

const SORT_MAP = {
  created_at: 'p.created_at',
  project_code: 'p.project_code',
  nome_projeto: 'p.nome_projeto',
  status: 'p.status',
  prazo_envio_orcamento: 'p.prazo_envio_orcamento',
  valor_proposta: 'p.valor_proposta',
  dias_restantes_prazo: '(p.prazo_envio_orcamento - CURRENT_DATE)',
  client_razao_social: 'c.razao_social',
};

export async function GET(request) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const client_id = searchParams.get('client_id');
    const responsavel = searchParams.get('responsavel');
    const date_from = searchParams.get('date_from');
    const date_to = searchParams.get('date_to');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const sort = searchParams.get('sort') || 'created_at';
    const order = searchParams.get('order') || 'desc';
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(`(unaccent(p.nome_projeto) ILIKE unaccent($${i}) OR unaccent(c.razao_social) ILIKE unaccent($${i}) OR p.project_code ILIKE $${i})`);
      values.push(`%${search}%`); i++;
    }
    if (status) {
      conditions.push(`p.status = ANY($${i++}::project_status[])`);
      values.push(status.split(','));
    }
    if (client_id) { conditions.push(`p.client_id = $${i++}`); values.push(client_id); }
    if (responsavel) { conditions.push(`unaccent(p.contato_responsavel) ILIKE unaccent($${i++})`); values.push(`%${responsavel}%`); }
    if (date_from) { conditions.push(`p.data_recebimento >= $${i++}`); values.push(date_from); }
    if (date_to) { conditions.push(`p.data_recebimento <= $${i++}`); values.push(date_to); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortExpr = SORT_MAP[sort] || 'p.created_at';
    const orderDir = order === 'asc' ? 'ASC' : 'DESC';

    const [countRes, dataRes] = await Promise.all([
      pool.query(`SELECT COUNT(*) FROM projects p LEFT JOIN clients c ON c.id = p.client_id ${where}`, values),
      pool.query(`
        SELECT
          p.id, p.project_code, p.nome_projeto, p.contato_responsavel, p.status,
          p.data_recebimento, p.prazo_envio_orcamento, p.data_envio_proposta,
          p.valor_proposta, p.tipo_revisao, p.observacoes, p.created_at,
          c.id AS client_id, c.razao_social AS client_razao_social,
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
        ${where}
        GROUP BY p.id, c.id, u.id
        ORDER BY ${sortExpr} ${orderDir} NULLS LAST
        LIMIT $${i} OFFSET $${i + 1}
      `, [...values, limit, offset]),
    ]);

    return NextResponse.json({
      data: dataRes.rows,
      total: parseInt(countRes.rows[0].count),
      page,
      limit,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function POST(request) {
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
    if (!client_id) return NextResponse.json({ error: 'Cliente obrigatório' }, { status: 422 });

    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO projects (nome_projeto, client_id, contato_responsavel, status,
        data_recebimento, prazo_envio_orcamento, data_envio_proposta,
        valor_proposta, tipo_revisao, observacoes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [nome_projeto, client_id, contato_responsavel || null, status || 'lead',
       data_recebimento || null, prazo_envio_orcamento || null, data_envio_proposta || null,
       valor_proposta || null, tipo_revisao || null, observacoes || null, user.id]
    );
    await client.query(
      `INSERT INTO project_status_history (project_id, status_anterior, status_novo, changed_by, observacao)
       VALUES ($1, NULL, $2, $3, $4)`,
      [rows[0].id, rows[0].status, user.id, 'Cadastro inicial']
    );
    await client.query('COMMIT');
    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  } finally {
    client.release();
  }
}
