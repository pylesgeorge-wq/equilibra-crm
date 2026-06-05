import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/apiHelpers';

export async function GET(request) {
  const { error, user } = await requireAuth(request);
  if (error) return error;
  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, role, active, created_at FROM users WHERE id = $1',
      [user.id]
    );
    if (!rows[0]) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
