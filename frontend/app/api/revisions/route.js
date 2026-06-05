import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

export async function GET(request) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { searchParams } = new URL(request.url);
    const project_id = searchParams.get('project_id');
    const status_revisao = searchParams.get('status_revisao');
    const tipo_revisao = searchParams.get('tipo_revisao');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];
    let i = 1;
    if (project_id) { conditions.push(`r.project_id = $${i++}`); values.push(project_id); }
    if (status_revisao) { conditions.push(`r.status_revisao = $${i++}`); values.push(status_revisao); }
    if (tipo_revisao) { conditions.push(`r.tipo_revisao = $${i++}`); values.push(tipo_revisao); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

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
  try {
    const { project_id, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes } = await request.json();

    if (!project_id) return NextResponse.json({ error: 'Projeto obrigatório' }, { status: 422 });
    if (!tipo_revisao) return NextResponse.json({ error: 'Tipo de revisão obrigatório' }, { status: 422 });

    const countRes = await pool.query(
      'SELECT COALESCE(MAX(num_revisao), 0) + 1 AS next_num FROM revisions WHERE project_id = $1',
      [project_id]
    );
    const num_revisao = countRes.rows[0].next_num;

    const { rows } = await pool.query(
      `INSERT INTO revisions (project_id, num_revisao, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [project_id, num_revisao, data_revisao || null, tipo_revisao, motivo_revisao || null,
       novo_valor || null, status_revisao || 'pendente', observacoes || null, user.id]
    );

    await pool.query('UPDATE projects SET tipo_revisao = $1 WHERE id = $2', [tipo_revisao, project_id]);

    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
