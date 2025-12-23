const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key';

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
  await db.init();
  const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return res.status(400).json({ error: 'Email already in use' });

  // Only allow self-registration as 'student' (prevent users from self-assigning admin/librarian)
  let insertRole = 'user';
  if (role === 'student') insertRole = 'student';
  if (role === 'librarian' || role === 'admin') {
    return res.status(403).json({ error: 'Cannot self-register as admin or librarian' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const id = db.run('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', [name || '', email, hash, insertRole]);
  res.json({ id, email, role: insertRole });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
  await db.init();
  const user = db.get('SELECT id,name,email,password,role FROM users WHERE email = ?', [email]);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const ok = bcrypt.compareSync(password, user.password);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

module.exports = router;
