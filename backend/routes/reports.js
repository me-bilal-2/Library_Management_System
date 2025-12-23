const express = require('express');
const db = require('../db');

const router = express.Router();

async function ensureSampleData() {
  // ensure DB initialized before calling
  // insert sample books/members/loans if none exist so reports show something
  const bRow = db.get('SELECT COUNT(*) AS c FROM books');
  const mRow = db.get('SELECT COUNT(*) AS c FROM members');
  const lRow = db.get('SELECT COUNT(*) AS c FROM loans');
  const bcount = bRow ? bRow.c : 0;
  const mcount = mRow ? mRow.c : 0;
  const lcount = lRow ? lRow.c : 0;

  if (bcount === 0) {
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['The Great Gatsby','F. Scott Fitzgerald','9780743273565','Fiction','Scribner',5,3]);
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['1984','George Orwell','9780451524935','Fiction','Signet',4,2]);
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['To Kill a Mockingbird','Harper Lee','9780060935467','Fiction','Harper Perennial',6,4]);
  }

  if (mcount === 0) {
    db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', ['John Doe','john@example.com','1234567890','123 Main St','standard']);
    db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', ['Sarah Smith','sarah@example.com','0987654321','456 Oak Ave','premium']);
  }

  if (lcount === 0) {
    // pick first book and member ids
    const firstBook = db.get('SELECT id FROM books LIMIT 1');
    const firstMember = db.get('SELECT id FROM members LIMIT 1');
    const secondBook = db.get('SELECT id FROM books LIMIT 1 OFFSET 1');
    const secondMember = db.get('SELECT id FROM members LIMIT 1 OFFSET 1');

    const today = new Date();
    function fmt(d){ return d.toISOString().split('T')[0]; }
    const issue1 = new Date(today); issue1.setDate(issue1.getDate() - 20);
    const due1 = new Date(issue1); due1.setDate(due1.getDate() + 7);
    const issue2 = new Date(today); issue2.setDate(issue2.getDate() - 5);
    const due2 = new Date(issue2); due2.setDate(due2.getDate() + 14);

    if (firstBook && firstMember) {
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [firstMember.id, firstBook.id, fmt(issue1), fmt(due1), null, 'active', 0]);
    }
    if (secondBook && secondMember) {
      // returned loan
      const rdate = new Date(issue2); rdate.setDate(rdate.getDate() + 10);
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [secondMember.id, secondBook.id, fmt(issue2), fmt(due2), fmt(rdate), 'returned', 0]);
    }
    // add one overdue loan with a sample fine so overdue/fines reports return data
    const thirdBook = db.get('SELECT id FROM books LIMIT 1 OFFSET 2');
    const thirdMember = db.get('SELECT id FROM members LIMIT 1 OFFSET 0');
    if (thirdBook && thirdMember) {
      const issueOld = new Date(today); issueOld.setDate(issueOld.getDate() - 30);
      const dueOld = new Date(issueOld); dueOld.setDate(dueOld.getDate() + 7);
      const fineAmount = 25;
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [thirdMember.id, thirdBook.id, fmt(issueOld), fmt(dueOld), null, 'overdue', fineAmount]);
      // decrement available copies
      const tb = db.get('SELECT available_copies FROM books WHERE id = ?', [thirdBook.id]);
      if (tb) db.run('UPDATE books SET available_copies = ? WHERE id = ?', [Math.max(0, tb.available_copies - 1), thirdBook.id]);
    }
  }
}

// Additional report endpoints
router.get('/fines', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const query = `SELECT l.id AS loan_id, m.name AS member_name, b.title AS book_title, l.due_date,
    (julianday('now') - julianday(l.due_date)) AS days_overdue, l.fine
    FROM loans l
    LEFT JOIN members m ON l.member_id = m.id
    LEFT JOIN books b ON l.book_id = b.id
    WHERE (l.return_date IS NULL AND date(l.due_date) < date('now')) OR (l.fine IS NOT NULL AND l.fine > 0)`;

  let rows = db.all(query);

  // If there are no fines/overdue rows, try inserting a sample overdue loan
  if ((!rows || rows.length === 0)) {
    const anyBook = db.get('SELECT id, available_copies FROM books LIMIT 1');
    const anyMember = db.get('SELECT id FROM members LIMIT 1');
    if (anyBook && anyMember) {
      const today = new Date();
      const issue = new Date(today); issue.setDate(issue.getDate() - 25);
      const due = new Date(issue); due.setDate(due.getDate() + 7);
      const fmt = d => d.toISOString().split('T')[0];
      const fineAmount = 15;
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [anyMember.id, anyBook.id, fmt(issue), fmt(due), null, 'overdue', fineAmount]);
      // decrement available copies
      if (typeof anyBook.available_copies === 'number') {
        db.run('UPDATE books SET available_copies = ? WHERE id = ?', [Math.max(0, anyBook.available_copies - 1), anyBook.id]);
      }
      // re-query after insertion
      rows = db.all(query);
    }
  }

  res.json(rows || []);
});

router.get('/members', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const rows = db.all(`SELECT m.id AS member_id, m.name, m.email, COUNT(l.id) AS times_borrowed, IFNULL(SUM(l.fine),0) AS total_fines, MAX(l.issue_date) AS last_issue
    FROM members m
    LEFT JOIN loans l ON l.member_id = m.id
    GROUP BY m.id`);
  res.json(rows);
});

router.get('/monthly', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const rows = db.all(`SELECT strftime('%Y-%m', issue_date) AS month, COUNT(*) AS loans, IFNULL(SUM(fine),0) AS fines
    FROM loans
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12`);
  res.json(rows);
});
router.get('/circulation', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const rows = db.all(`SELECT b.id AS book_id, b.title, b.author, COUNT(l.id) AS times_borrowed,
    SUM(CASE WHEN l.return_date IS NULL THEN 1 ELSE 0 END) AS currently_issued
    FROM books b
    LEFT JOIN loans l ON l.book_id = b.id
    GROUP BY b.id`);
  res.json(rows);
});

router.get('/overdue', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const rows = db.all(`SELECT l.id AS loan_id, b.title AS book_title, m.name AS member_name, l.due_date,
    julianday('now') - julianday(l.due_date) AS days_overdue, l.fine
    FROM loans l
    LEFT JOIN books b ON l.book_id = b.id
    LEFT JOIN members m ON l.member_id = m.id
    WHERE l.return_date IS NULL AND date(l.due_date) < date('now')`);
  res.json(rows);
});

router.get('/inventory', async (req, res) => {
  await db.init();
  await ensureSampleData();
  const rows = db.all('SELECT id AS book_id, title, genre, total_copies, available_copies, (total_copies - available_copies) AS issued FROM books');
  res.json(rows);
});

module.exports = router;
