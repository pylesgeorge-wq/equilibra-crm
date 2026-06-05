import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/apiHelpers';

export async function PUT(request, { params }) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { project_id, data_revisao, tipo_revisao, motivo_revisao, novo_valor, status_revisao, observacoes } = await request.json();
    const { rows } = await pool.query(
      `UPDATE revisions SET
        project_id=$1, data_revisao=$2, tipo_revisao=$3, motivo_revisao=$4,
        novo_valor=$5, status_revisao=$6, observacoes=$7
       WHERE id = $8 RETURNING *`,
      [project_id, data_revisao || null, tipo_revisao, motivo_revisao || null,
       novo_valor || null, status_revisao || 'pendente', observacoes || null, params.id]
    );
    if (!rows[0]) return NextResponse.json({ error: 'Revisão não encontrada' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  try {
    const { rowCount } = await pool.query('DELETE FROM revisions WHERE id = $1', [params.id]);
    if (!rowCount) return NextResponse.json({ error: 'Revisão não encontrada' }, { status: 404 });
    return new Response(null, { status: 204 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
