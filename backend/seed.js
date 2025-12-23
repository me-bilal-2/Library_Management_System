const bcrypt = require('bcryptjs');
const db = require('./db');

async function seed() {
  await db.init();

  // Create admin user
  const adminEmail = 'admin@example.com';
  const exists = db.get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!exists) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.run('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', ['Admin', adminEmail, hash, 'admin']);
    console.log('Admin user created: admin@example.com / admin123');
  }

  // Create a demo student user so students can login
  const studentEmail = 'student@example.com';
  const studentExists = db.get('SELECT id FROM users WHERE email = ?', [studentEmail]);
  if (!studentExists) {
    const shash = bcrypt.hashSync('student123', 10);
    db.run('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', ['Student', studentEmail, shash, 'student']);
    console.log('Student user created: student@example.com / student123');
  }

  // Sample books
  const bcountRow = db.get('SELECT COUNT(*) AS c FROM books');
  const bcount = bcountRow ? bcountRow.c : 0;
  if (bcount === 0) {
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['The Great Gatsby','F. Scott Fitzgerald','9780743273565','Fiction','Scribner',5,5]);
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['1984','George Orwell','9780451524935','Fiction','Signet',4,4]);
    db.run('INSERT INTO books (title,author,isbn,genre,publisher,total_copies,available_copies) VALUES (?,?,?,?,?,?,?)', ['To Kill a Mockingbird','Harper Lee','9780060935467','Fiction','Harper Perennial',6,6]);
    console.log('Sample books inserted');
  }

  // Sample members
  const mcountRow = db.get('SELECT COUNT(*) AS c FROM members');
  const mcount = mcountRow ? mcountRow.c : 0;
  if (mcount === 0) {
    db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', ['John Doe','john@example.com','1234567890','123 Main St','standard']);
    db.run('INSERT INTO members (name,email,phone,address,membership_type) VALUES (?,?,?,?,?)', ['Sarah Smith','sarah@example.com','0987654321','456 Oak Ave','premium']);
    console.log('Sample members inserted');
  }

  // Sample loans (requests/issued/returned) — ensure loans exist for reports
  const lcountRow = db.get('SELECT COUNT(*) AS c FROM loans');
  const lcount = lcountRow ? lcountRow.c : 0;
  if (lcount === 0) {
    const firstBook = db.get('SELECT id, available_copies FROM books LIMIT 1');
    const secondBook = db.get('SELECT id, available_copies FROM books LIMIT 1 OFFSET 1');
    const firstMember = db.get('SELECT id FROM members LIMIT 1');
    const secondMember = db.get('SELECT id FROM members LIMIT 1 OFFSET 1');

    function fmt(d){ return d.toISOString().split('T')[0]; }
    const today = new Date();

    if (firstBook && firstMember) {
      const issueDate = new Date(today); issueDate.setDate(issueDate.getDate() - 20);
      const dueDate = new Date(issueDate); dueDate.setDate(dueDate.getDate() + 14);
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,status) VALUES (?,?,?,?,?)', [firstMember.id, firstBook.id, fmt(issueDate), fmt(dueDate), 'active']);
      // decrement available copies if possible
      if (typeof firstBook.available_copies === 'number') {
        db.run('UPDATE books SET available_copies = ? WHERE id = ?', [Math.max(0, firstBook.available_copies - 1), firstBook.id]);
      }
    }

    if (secondBook && secondMember) {
      const issueDate2 = new Date(today); issueDate2.setDate(issueDate2.getDate() - 40);
      const dueDate2 = new Date(issueDate2); dueDate2.setDate(dueDate2.getDate() + 14);
      const returnDate2 = new Date(issueDate2); returnDate2.setDate(returnDate2.getDate() + 10);
      db.run('INSERT INTO loans (member_id,book_id,issue_date,due_date,return_date,status,fine) VALUES (?,?,?,?,?,?,?)', [secondMember.id, secondBook.id, fmt(issueDate2), fmt(dueDate2), fmt(returnDate2), 'returned', 0]);
      // do not decrement available copies for returned loan
    }

    console.log('Sample loans inserted');
  }

  console.log('Seeding complete.');
}

seed().catch(e => console.error(e));
