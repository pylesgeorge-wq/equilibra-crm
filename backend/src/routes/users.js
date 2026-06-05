const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const pool = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, role, active, created_at FROM users ORDER BY name'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

router.post('/',
  body('name').trim().notEmpty().withMessage('Nome obrigatório'),
  body('email').isEmail().withMessage('E-mail inválido'),
  body('password').isLength({ min: 8 }).withMessage('Senha deve ter no mínimo 8 caracteres'),
  body('role').isIn(['admin', 'colaborador']).withMessage('Papel inválido'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { name, email, password, role } = req.body;
    try {
      const exists = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
      if (exists.rows.length) return res.status(409).json({ error: 'E-mail já cadastrado' });

      const hash = await bcrypt.hash(password, 10);
      const { rows } = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role, active, created_at`,
        [name, email.toLowerCase(), hash, role]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
);

router.put('/:id',
  body('name').optional().trim().notEmpty(),
  body('email').optional().isEmail(),
  body('role').optional().isIn(['admin', 'colaborador']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { id } = req.params;
    const { name, email, role, active, password } = req.body;
    try {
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
      if (!fields.length) return res.status(422).json({ error: 'Nenhum campo para atualizar' });

      values.push(id);
      const { rows } = await pool.query(
        `UPDATE users SET ${fields.join(', ')} WHERE id = $${i}
         RETURNING id, name, email, role, active, created_at`,
        values
      );
      if (!rows.length) return res.status(404).json({ error: 'Usuário não encontrado' });
      res.json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
);

module.exports = router;
