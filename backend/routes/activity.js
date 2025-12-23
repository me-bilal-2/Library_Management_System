const express = require('express');
const db = require('../db');
const { authenticate, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Get activity log (admin only)
router.get('/', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  const rows = db.all('SELECT * FROM activity ORDER BY id DESC');
  res.json(rows);
});

// Add activity (internal use)
router.post('/', async (req, res) => {
  await db.init();
  const { action, details } = req.body;
  const id = db.run('INSERT INTO activity (action,details) VALUES (?,?)', [action, details || '']);
  const row = db.get('SELECT * FROM activity WHERE id = ?', [id]);
  res.json(row);
});

// Clear activity (admin only)
router.delete('/', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  db.run('DELETE FROM activity');
  res.json({ success: true });
});

module.exports = router;
