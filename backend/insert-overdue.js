const db = require('./db');
(async ()=>{
  await db.init();
  const overdueExists = db.get("SELECT id FROM loans WHERE return_date IS NULL AND date(due_date) < date('now') LIMIT 1");
  if (overdueExists) { console.log('Overdue loan already exists:', overdueExists.id); process.exit(0); }
  const book = db.get('SELECT id, available_copies FROM books LIMIT 1');
  const member = db.get('SELECT id FROM members LIMIT 1');
  if (!book || !member) { console.error('No book or member present'); process.exit(1); }
  function fmt(d){ return d.toISOString().split('T')[0]; }
  const today = new Date();
  const issue = new Date(today); issue.setDate(issue.getDate() - 30);
  const due = new Date(issue); due.setDate(due.getDate() + 7);
  const fine = 10;
  db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [member.id, book.id, fmt(issue), fmt(due), null, 'overdue', fine]);
  // decrement copies
  db.run('UPDATE books SET available_copies = ? WHERE id = ?', [Math.max(0, book.available_copies - 1), book.id]);
  console.log('Inserted overdue loan');
  process.exit(0);
})();
