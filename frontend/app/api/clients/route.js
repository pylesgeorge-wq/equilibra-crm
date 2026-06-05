import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

export async function GET(request) {
  const { error } = await requireAuth(request);
  if (error) return error;
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const segmento = searchParams.get('segmento');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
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

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRes, dataRes] = await Promise.all([
      pool.query(`SELECT COUNT(*) FROM clients c ${where}`, values),
      pool.query(`
        SELECT c.*, COUNT(p.id)::int AS total_projetos
        FROM clients c
        LEFT JOIN projects p ON p.client_id = c.id
        ${where}
        GROUP BY c.id
        ORDER BY c.razao_social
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
      `INSERT INTO clients (
        razao_social, nome_fantasia, cnpj, segmento,
        contato_principal_nome, contato_principal_cargo, contato_principal_telefone, contato_principal_email,
        contato_secundario_nome, contato_secundario_cargo, contato_secundario_telefone, contato_secundario_email,
        cidade, estado, observacoes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [razao_social, nome_fantasia || null, cnpj || null, segmento || null,
       contato_principal_nome || null, contato_principal_cargo || null, contato_principal_telefone || null, contato_principal_email || null,
       contato_secundario_nome || null, contato_secundario_cargo || null, contato_secundario_telefone || null, contato_secundario_email || null,
       cidade || null, estado || null, observacoes || null]
    );
    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
