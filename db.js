const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// абсолютный путь
const dbPath = path.join(__dirname, 'blog.db');
const db = new sqlite3.Database(dbPath);

// создаём таблицу при первом запуске
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT,
      is_published BOOLEAN DEFAULT 0,
      published_at DATETIME
    )
  `);
});

//promise-обёртка для db.run (INSERT / UPDATE / DELETE)
const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

// для SELECT, который вернёт много строк
const all = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// для SELECT, который вернёт одну строку
const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

module.exports = { run, all, get, db };