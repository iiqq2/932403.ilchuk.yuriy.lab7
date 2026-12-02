const { openDatabase } = require('./database');
const { migrate } = require('./migrate');
const { priorities, getItems, createItem } = require('./models/shopping');

function generateItems() {
  const names = [
    'Молоко', 'Хлеб', 'Яйца', 'Яблоки', 'Гречка', 'Сыр',
    'Картофель', 'Чай', 'Курица', 'Йогурт', 'Мыло', 'Макароны'
  ];

  return names.map((item_name, index) => ({
    item_name,
    priority: priorities[index % priorities.length],
    purchased: index % 2 === 0
  }));
}

function seed(db) {
  db.exec('BEGIN');
  try {
    const existingNames = new Set(getItems(db).map((item) => item.item_name));
    let count = 0;

    for (const item of generateItems()) {
      if (!existingNames.has(item.item_name)) {
        createItem(db, item);
        count++;
      }
    }

    db.exec('COMMIT');
    return count;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

if (require.main === module) {
  const db = openDatabase();
  try {
    migrate(db);
    console.log(`Добавлено демонстрационных покупок: ${seed(db)}`);
  } finally {
    db.close();
  }
}

module.exports = { seed };
