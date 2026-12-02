const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const databasePath = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'shopping.sqlite');

function openDatabase(filename = databasePath) {
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }

  return new DatabaseSync(filename);
}

module.exports = { databasePath, openDatabase };
