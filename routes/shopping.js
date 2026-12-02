const express = require('express');
const {
  priorities,
  getItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem
} = require('../models/shopping');

function shoppingRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const { priority } = req.query;

    if (priority !== undefined && !priorities.includes(priority)) {
      return res.status(400).json({ error: 'priority должен быть LOW, MEDIUM или HIGH.' });
    }

    res.json(getItems(db, priority));
  });

  router.post('/', (req, res) => {
    const { item_name, priority, purchased = false } = req.body ?? {};

    if (typeof item_name !== 'string' || !item_name.trim()) {
      return res.status(400).json({ error: 'item_name должен быть непустой строкой.' });
    }
    if (!priorities.includes(priority)) {
      return res.status(400).json({ error: 'priority должен быть LOW, MEDIUM или HIGH.' });
    }
    if (typeof purchased !== 'boolean') {
      return res.status(400).json({ error: 'purchased должен быть логическим значением.' });
    }

    const item = createItem(db, { item_name: item_name.trim(), priority, purchased });
    res.status(201).json(item);
  });

  router.param('id', (req, res, next, value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'id должен быть положительным целым числом.' });
    }

    req.itemId = id;
    next();
  });

  router.get('/:id', (req, res) => {
    const item = getItemById(db, req.itemId);
    if (!item) {
      return res.status(404).json({ error: 'Покупка не найдена.' });
    }

    res.json(item);
  });

  router.patch('/:id', (req, res) => {
    let changes;

    if (req.body !== undefined) {
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Тело запроса должно быть JSON-объектом.' });
      }

      const fields = Object.keys(req.body);
      const allowedFields = ['item_name', 'priority', 'purchased'];
      if (!fields.length || fields.some((field) => !allowedFields.includes(field))) {
        return res.status(400).json({ error: 'Укажи item_name, priority или purchased.' });
      }

      const { item_name, priority, purchased } = req.body;
      if (item_name !== undefined && (typeof item_name !== 'string' || !item_name.trim())) {
        return res.status(400).json({ error: 'item_name должен быть непустой строкой.' });
      }
      if (priority !== undefined && !priorities.includes(priority)) {
        return res.status(400).json({ error: 'priority должен быть LOW, MEDIUM или HIGH.' });
      }
      if (purchased !== undefined && typeof purchased !== 'boolean') {
        return res.status(400).json({ error: 'purchased должен быть логическим значением.' });
      }

      changes = { item_name: item_name?.trim(), priority, purchased };
    } else if (Number(req.get('content-length')) > 0 || req.get('transfer-encoding')) {
      return res.status(400).json({ error: 'Тело запроса должно быть в формате JSON.' });
    }

    const item = updateItem(db, req.itemId, changes);
    if (!item) {
      return res.status(404).json({ error: 'Покупка не найдена.' });
    }

    res.json(item);
  });

  router.delete('/:id', (req, res) => {
    if (!deleteItem(db, req.itemId)) {
      return res.status(404).json({ error: 'Покупка не найдена.' });
    }

    res.status(204).end();
  });

  return router;
}

module.exports = { shoppingRouter };
