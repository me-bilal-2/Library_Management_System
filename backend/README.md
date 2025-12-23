# Library Backend

This is a minimal Node.js + Express backend for the Library Management System frontend in the parent folder. It uses SQLite via `sql.js` (WASM) and provides endpoints for auth, books, members, loans, and reports.

Database location:

- The SQLite database file is stored at `data/library.db` in the project root. The backend will create the `data` directory and `library.db` automatically when it first runs.

Quick start (Windows PowerShell):

```powershell
cd "c:\Users\cz 3\Desktop\library management system\backend"
npm install
npm run seed
npm start
```

The server listens on port 3000 by default and serves the frontend files from the parent folder so you can open `http://localhost:3000/index.html`.
