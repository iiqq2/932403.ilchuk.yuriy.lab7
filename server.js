const express = require('express');
const { openDatabase } = require('./database');
const { migrate } = require('./migrate');
const { shoppingRouter } = require('./routes/shopping');

function createApp(db) {
  const app = express();

  app.set('query parser', 'extended');
  app.use(express.json());
  app.use('/api/shopping', shoppingRouter(db));

  app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не найден.' });
  });

  app.use((error, req, res, next) => {
    if (error.status === 400) {
      return res.status(400).json({ error: 'Некорректный JSON.' });
    }

    console.error(error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
  });

  return app;
}

if (require.main === module) {
  const db = openDatabase();
  migrate(db);

  const app = createApp(db);
  const port = Number(process.env.PORT ?? 3000);
  const server = app.listen(port, '127.0.0.1', (error) => {
    if (error) throw error;
    console.log(`Список покупок: http://localhost:${server.address().port}/api/shopping`);
  });

  server.on('close', () => db.close());
}

module.exports = { createApp };
