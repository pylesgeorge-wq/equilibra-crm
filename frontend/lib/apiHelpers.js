import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import pool from '@/lib/db';

function getAuthUser(request) {
  const token = request.cookies.get('session')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export async function requireAuth(request) {
  const user = getAuthUser(request);
  if (!user) {
    return { error: NextResponse.json({ error: 'Não autenticado' }, { status: 401 }) };
  }
  try {
    const { rows } = await pool.query('SELECT active FROM users WHERE id = $1', [user.id]);
    if (!rows[0]?.active) {
      return { error: NextResponse.json({ error: 'Conta desativada' }, { status: 401 }) };
    }
  } catch {
    return { error: NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 }) };
  }
  return { user };
}

export async function requireAdmin(request) {
  const { error, user } = await requireAuth(request);
  if (error) return { error };
  if (user.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Acesso restrito a administradores' }, { status: 403 }) };
  }
  return { user };
}

export function err(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
