const express = require('express');
const db = require('../db');
const { authenticate, authorizeRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  await db.init();
  const rows = db.all(`SELECT l.*, m.name AS member_name, b.title AS book_title
    FROM loans l
    LEFT JOIN members m ON l.member_id = m.id
    LEFT JOIN books b ON l.book_id = b.id
    ORDER BY l.id DESC`);
  res.json(rows);
});

// Student: request a book assignment
router.post('/request', authenticate, async (req, res) => {
  await db.init();
  const auth = req.user;
  const { book_id } = req.body;
  if (!auth || !auth.email) return res.status(400).json({ error: 'Authenticated member required' });

  const email = auth.email;
  const name = auth.name || '';

  // find or create member
  let member = db.get('SELECT * FROM members WHERE email = ?', [email]);
  if (!member) {
    const mid = db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', [name, email, '', '', 'standard']);
    member = db.get('SELECT * FROM members WHERE id = ?', [mid]);
  }

  // create a loan request with status 'requested'
  const reqId = db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,fine,status) VALUES (?,?,?,?,?,?,?)', [member.id, book_id, null, null, null, 0, 'requested']);
  db.run('INSERT INTO activity (action,details) VALUES (?,?)', ['request', `Loan request ${reqId} for book ${book_id} by ${member.id}`]);
  res.json({ id: reqId, status: 'requested' });
});

// Admin: list pending requests
router.get('/requests', async (req, res) => {
  await db.init();
  const rows = db.all(`SELECT l.*, m.name AS member_name, b.title AS book_title
    FROM loans l
    LEFT JOIN members m ON l.member_id = m.id
    LEFT JOIN books b ON l.book_id = b.id
    WHERE l.status = 'requested' ORDER BY l.id DESC`);
  res.json(rows);
});

// Admin: approve a request -> issue the loan
router.post('/approve/:id', async (req, res) => {
  await db.init();
  const id = req.params.id;
  const loan = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  if (!loan) return res.status(404).json({ error: 'Request not found' });
  if (loan.status !== 'requested') return res.status(400).json({ error: 'Not a pending request' });

  const book = db.get('SELECT * FROM books WHERE id = ?', [loan.book_id]);
  if (!book || book.available_copies <= 0) return res.status(400).json({ error: 'No copies available' });

  const issueDate = new Date().toISOString().split('T')[0];
  const due = new Date(); due.setDate(due.getDate() + 14);
  const dueDate = due.toISOString().split('T')[0];

  db.run('UPDATE loans SET issue_date = ?, due_date = ?, status = ? WHERE id = ?', [issueDate, dueDate, 'active', id]);
  db.run('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?', [loan.book_id]);
  db.run('INSERT INTO activity (action,details) VALUES (?,?)', ['approve', `Loan ${id} approved`]);

  const updated = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  res.json(updated);
});

// Admin: deny a request
router.post('/deny/:id', authenticate, authorizeRole('admin'), async (req, res) => {
  await db.init();
  const id = req.params.id;
  const loan = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  if (!loan) return res.status(404).json({ error: 'Request not found' });
  if (loan.status !== 'requested') return res.status(400).json({ error: 'Not a pending request' });

  db.run('UPDATE loans SET status = ? WHERE id = ?', ['denied', id]);
  db.run('INSERT INTO activity (action,details) VALUES (?,?)', ['deny', `Loan ${id} denied`]);
  const updated = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  res.json(updated);
});

router.post('/issue', async (req, res) => {
  await db.init();
  const { member_id, book_id, issue_date, due_date } = req.body;
  const book = db.get('SELECT * FROM books WHERE id = ?', [book_id]);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  if (book.available_copies <= 0) return res.status(400).json({ error: 'No copies available' });

  const id = db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date) VALUES (?,?,?,?)', [member_id, book_id, issue_date, due_date]);

  db.run('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?', [book_id]);
  db.run('INSERT INTO activity (action,details) VALUES (?,?)', ['issue', `Loan ${id} issued`]);

  const loan = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  res.json(loan);
});

router.post('/return/:id', async (req, res) => {
  await db.init();
  const id = req.params.id;
  const loan = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  if (!loan) return res.status(404).json({ error: 'Loan not found' });
  if (loan.return_date) return res.status(400).json({ error: 'Already returned' });

  const returnDate = req.body.return_date || new Date().toISOString().split('T')[0];

  // simple fine calculation: $1 per overdue day
  const due = new Date(loan.due_date);
  const ret = new Date(returnDate);
  let fine = 0;
  if (ret > due) {
    const diff = Math.ceil((ret - due) / (1000 * 60 * 60 * 24));
    fine = diff;
  }

  db.run('UPDATE loans SET return_date = ?, fine = ? WHERE id = ?', [returnDate, fine, id]);
  db.run('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?', [loan.book_id]);
  db.run('INSERT INTO activity (action,details) VALUES (?,?)', ['return', `Loan ${id} returned, fine ${fine}`]);

  const updated = db.get('SELECT * FROM loans WHERE id = ?', [id]);
  res.json(updated);
});

module.exports = router;
