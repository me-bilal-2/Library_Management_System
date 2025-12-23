const db = require('./db');
(async ()=>{
  await db.init();
  const rows = db.all(`SELECT l.id AS loan_id, m.name AS member_name, b.title AS book_title, l.due_date,
    (julianday('now') - julianday(l.due_date)) AS days_overdue, l.fine
    FROM loans l
    LEFT JOIN members m ON l.member_id = m.id
    LEFT JOIN books b ON l.book_id = b.id
    WHERE (l.return_date IS NULL AND date(l.due_date) < date('now')) OR (l.fine IS NOT NULL AND l.fine > 0)`);
  console.log(rows);
})();
