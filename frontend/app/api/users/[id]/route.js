import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { requireAdmin } from '@/lib/apiHelpers';

export async function PUT(request, { params }) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  try {
    const { name, email, role, active, password } = await request.json();
    const fields = [];
    const values = [];
    let i = 1;
    if (name !== undefined) { fields.push(`name = $${i++}`); values.push(name); }
    if (email !== undefined) { fields.push(`email = $${i++}`); values.push(email.toLowerCase()); }
    if (role !== undefined) { fields.push(`role = $${i++}`); values.push(role); }
    if (active !== undefined) { fields.push(`active = $${i++}`); values.push(active); }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      fields.push(`password_hash = $${i++}`);
      values.push(hash);
    }
    if (!fields.length) {
      return NextResponse.json({ error: 'Nenhum campo para atualizar' }, { status: 422 });
    }
    values.push(params.id);
    const { rows } = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${i}
       RETURNING id, name, email, role, active, created_at`,
      values
    );
    if (!rows[0]) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
