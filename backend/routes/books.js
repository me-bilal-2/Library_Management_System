const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  await db.init();
  const rows = db.all('SELECT * FROM books ORDER BY id DESC');
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  await db.init();
  const book = db.get('SELECT * FROM books WHERE id = ?', [req.params.id]);
  if (!book) return res.status(404).json({ error: 'Not found' });
  res.json(book);
});

router.post('/', async (req, res) => {
  await db.init();
  const { title, author, isbn, genre, publisher, total_copies } = req.body;
  const copies = parseInt(total_copies || 1);
  const id = db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', [title, author, isbn, genre, publisher, copies, copies]);
  const book = db.get('SELECT * FROM books WHERE id = ?', [id]);
  res.json(book);
});

router.put('/:id', async (req, res) => {
  await db.init();
  const id = req.params.id;
  const { title, author, isbn, genre, publisher, total_copies } = req.body;
  const copies = parseInt(total_copies || 1);
  db.run('UPDATE books SET title=?,author=?,isbn=?,genre=?,publisher=?,total_copies=?,available_copies=? WHERE id=?', [title, author, isbn, genre, publisher, copies, copies, id]);
  const book = db.get('SELECT * FROM books WHERE id = ?', [id]);
  res.json(book);
});

router.delete('/:id', async (req, res) => {
  await db.init();
  db.run('DELETE FROM books WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
