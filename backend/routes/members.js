const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  await db.init();
  const rows = db.all('SELECT * FROM members ORDER BY id DESC');
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  await db.init();
  const member = db.get('SELECT * FROM members WHERE id = ?', [req.params.id]);
  if (!member) return res.status(404).json({ error: 'Not found' });
  res.json(member);
});

router.post('/', async (req, res) => {
  await db.init();
  const { name, email, phone, address, membership_type } = req.body;
  const id = db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', [name, email, phone, address, membership_type]);
  const member = db.get('SELECT * FROM members WHERE id = ?', [id]);
  res.json(member);
});

router.put('/:id', async (req, res) => {
  await db.init();
  const id = req.params.id;
  const { name, email, phone, address, membership_type } = req.body;
  db.run('UPDATE members SET name=?,email=?,phone=?,address=?,membership_type=? WHERE id=?', [name, email, phone, address, membership_type, id]);
  const member = db.get('SELECT * FROM members WHERE id = ?', [id]);
  res.json(member);
});

router.delete('/:id', async (req, res) => {
  await db.init();
  db.run('DELETE FROM members WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
