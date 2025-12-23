const express = require('express');
const path = require('path');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const booksRoutes = require('./routes/books');
const membersRoutes = require('./routes/members');
const loansRoutes = require('./routes/loans');
const reportsRoutes = require('./routes/reports');
const usersRoutes = require('./routes/users');
const activityRoutes = require('./routes/activity');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Mount routes after DB init
const db = require('./db');

async function start() {
  await db.init();

  app.use('/api/auth', authRoutes);
  app.use('/api/books', booksRoutes);
  app.use('/api/members', membersRoutes);
  app.use('/api/loans', loansRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/activity', activityRoutes);

  // Serve frontend (parent folder)
  app.use(express.static(path.join(__dirname, '..')));

  app.listen(PORT, () => {
    console.log(`Library backend running on http://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error('Failed to start server', err);
});
