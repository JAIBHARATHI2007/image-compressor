const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// SQLite DB
const db = new sqlite3.Database(path.join(__dirname, 'compressor.db'), (err) => {
  if (err) {
    console.error('DB connect error:', err.message);
  } else {
    console.log('SQLite connected');
  }
});

// Table for compression logs
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS compress_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fileName TEXT,
      originalSize INTEGER,
      compressedSize INTEGER,
      savingsPercent REAL,
      quality INTEGER,
      maxWidth INTEGER,
      maxHeight INTEGER,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// API: save one log
app.post('/api/save-compress-log', (req, res) => {
  const {
    fileName,
    originalSize,
    compressedSize,
    savingsPercent,
    quality,
    maxWidth,
    maxHeight
  } = req.body;

  const stmt = `
    INSERT INTO compress_logs
      (fileName, originalSize, compressedSize, savingsPercent, quality, maxWidth, maxHeight)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    stmt,
    [fileName, originalSize, compressedSize, savingsPercent, quality, maxWidth, maxHeight],
    function (err) {
      if (err) {
        console.error('Insert error:', err.message);
        return res.status(500).json({ error: 'DB insert failed' });
      }
      res.json({ success: true, id: this.lastID });
    }
  );
});

// API: get last 20 logs
app.get('/api/logs', (req, res) => {
  db.all(
    `SELECT * FROM compress_logs ORDER BY createdAt DESC LIMIT 20`,
    [],
    (err, rows) => {
      if (err) {
        console.error('Select error:', err.message);
        return res.status(500).json({ error: 'DB select failed' });
      }
      res.json(rows);
    }
  );
});

// Fallback -> SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Image Compressor backend running on http://localhost:${PORT}`);
});
