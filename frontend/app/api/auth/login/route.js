import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '@/lib/db';

const RATE_LIMIT_WINDOW_MINUTES = 15;
const RATE_LIMIT_MAX_ATTEMPTS = 5;

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
}

export async function POST(request) {
  const ip = getClientIp(request);

  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'E-mail e senha obrigatórios' }, { status: 422 });
    }

    // Verificar rate limit antes de qualquer consulta de autenticação
    const { rows: attempts } = await pool.query(
      `SELECT COUNT(*) FROM login_attempts
       WHERE ip = $1 AND attempted_at > NOW() - INTERVAL '${RATE_LIMIT_WINDOW_MINUTES} minutes'`,
      [ip]
    );
    if (parseInt(attempts[0].count) >= RATE_LIMIT_MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: `Muitas tentativas. Tente novamente em ${RATE_LIMIT_WINDOW_MINUTES} minutos.` },
        { status: 429 }
      );
    }

    const { rows } = await pool.query(
      'SELECT id, name, email, password_hash, role, active FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    const user = rows[0];

    if (!user || !user.active || !(await bcrypt.compare(password, user.password_hash))) {
      // Registrar tentativa falha
      await pool.query('INSERT INTO login_attempts (ip) VALUES ($1)', [ip]);
      return NextResponse.json({ error: 'Credenciais inválidas ou conta inativa' }, { status: 401 });
    }

    // Login bem-sucedido: limpar tentativas anteriores e definir cookie de sessão
    await pool.query('DELETE FROM login_attempts WHERE ip = $1', [ip]);

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '4h' }
    );

    const sessionMaxAge = parseInt(process.env.JWT_EXPIRES_IN_SECONDS || String(4 * 60 * 60));

    const response = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    response.cookies.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: sessionMaxAge,
      path: '/',
    });
    return response;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
