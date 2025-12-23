const express = require('express');
const db = require('../db');
const { authenticate, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// List users (admin only)
router.get('/', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  const rows = db.all('SELECT id,name,email,role,created_at FROM users ORDER BY id DESC');
  res.json(rows);
});

// Update user role or delete (admin only)
router.put('/:id', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  const id = req.params.id;
  const { role } = req.body;
  db.run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  const user = db.get('SELECT id,name,email,role,created_at FROM users WHERE id = ?', [id]);
  res.json(user);
});

router.delete('/:id', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  const id = req.params.id;
  db.run('DELETE FROM users WHERE id = ?', [id]);
  res.json({ success: true });
});

module.exports = router;
