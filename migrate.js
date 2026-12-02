const { databasePath, openDatabase } = require('./database');

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shopping_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT NOT NULL CHECK (length(trim(item_name)) > 0),
      priority TEXT NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
      purchased BOOLEAN NOT NULL DEFAULT 0 CHECK (purchased IN (0, 1)),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
}

if (require.main === module) {
  const db = openDatabase();
  try {
    migrate(db);
    console.log(`Миграция выполнена: ${databasePath}`);
  } finally {
    db.close();
  }
}

module.exports = { migrate };
