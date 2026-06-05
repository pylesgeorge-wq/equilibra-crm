import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

export async function GET(request, { params }) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { rows } = await pool.query(
      `SELECT c.*, COUNT(p.id)::int AS total_projetos
       FROM clients c
       LEFT JOIN projects p ON p.client_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [params.id]
    );
    if (!rows[0]) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });

    const projects = await pool.query(
      `SELECT id, project_code, nome_projeto, status, data_recebimento,
              prazo_envio_orcamento, valor_proposta, created_at
       FROM projects WHERE client_id = $1 ORDER BY created_at DESC`,
      [params.id]
    );
    return NextResponse.json({ ...rows[0], projects: projects.rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const body = await request.json();
    const {
      razao_social, nome_fantasia, cnpj, segmento,
      contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
      contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
      cidade, estado, observacoes,
    } = body;

    if (!razao_social?.trim()) {
      return NextResponse.json({ error: 'Razão social obrigatória' }, { status: 422 });
    }

    const { rows } = await pool.query(
      `UPDATE clients SET
        razao_social=$1, nome_fantasia=$2, cnpj=$3, segmento=$4,
        contato_principal_nome=$5, contato_principal_cargo=$6, contato_principal_telefone=$7, contato_principal_email=$8,
        contato_secundario_nome=$9, contato_secundario_cargo=$10, contato_secundario_telefone=$11, contato_secundario_email=$12,
        cidade=$13, estado=$14, observacoes=$15
      WHERE id = $16
      RETURNING *`,
      [razao_social, nome_fantasia || null, cnpj || null, segmento || null,
       contato_principal_nome || null, contato_principal_cargo || null, contato_principal_telefone || null, contato_principal_email || null,
       contato_secundario_nome || null, contato_secundario_cargo || null, contato_secundario_telefone || null, contato_secundario_email || null,
       cidade || null, estado || null, observacoes || null, params.id]
    );
    if (!rows[0]) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
