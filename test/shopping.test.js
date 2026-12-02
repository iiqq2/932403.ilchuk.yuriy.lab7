const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { createApp } = require('../server');
const { openDatabase } = require('../database');
const { migrate } = require('../migrate');
const { seed } = require('../seed');
const { getItems, createItem } = require('../models/shopping');

async function startApi(t) {
  const db = openDatabase(':memory:');
  migrate(db);

  const server = createApp(db).listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    db.close();
  });

  const url = `http://127.0.0.1:${server.address().port}/api/shopping`;

  function request(suffix = '', method = 'GET', body) {
    const options = { method };
    if (body !== undefined) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }

    return fetch(`${url}${suffix}`, options);
  }

  return { db, request, url };
}

test('Миграция создаёт SQLite, seed заполняет таблицу без дубликатов', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'lab7-'));
  const filename = path.join(directory, 'data', 'shopping.sqlite');
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));

  const db = openDatabase(filename);
  try {
    migrate(db);
    assert.equal(getItems(db).length, 0);
    assert.equal(seed(db), 12);
    migrate(db);
    assert.equal(seed(db), 0);
    assert.throws(() => createItem(db, { item_name: 'Тест', priority: 'URGENT' }));
    assert.throws(() => createItem(db, { item_name: 'Тест', priority: 'LOW', purchased: 2 }));
  } finally {
    db.close();
  }

  const reopened = openDatabase(filename);
  try {
    const items = getItems(reopened);
    assert.equal(items.length, 12);
    assert.deepEqual([...new Set(items.map((item) => item.priority))], ['HIGH', 'MEDIUM', 'LOW']);
    assert.equal(items.filter((item) => item.purchased).length, 6);
  } finally {
    reopened.close();
  }
});

test('GET сортирует покупки HIGH, MEDIUM, LOW и фильтрует по приоритету', async (t) => {
  const { db, request } = await startApi(t);
  createItem(db, { item_name: 'Хлеб', priority: 'LOW' });
  createItem(db, { item_name: 'Сыр', priority: 'HIGH' });
  createItem(db, { item_name: 'Молоко', priority: 'MEDIUM' });
  createItem(db, { item_name: 'Яйца', priority: 'HIGH' });

  const response = await request();
  assert.equal(response.status, 200);
  const items = await response.json();
  assert.deepEqual(items.map((item) => item.item_name), ['Сыр', 'Яйца', 'Молоко', 'Хлеб']);

  const filtered = await request('?priority=HIGH');
  assert.equal(filtered.status, 200);
  assert.deepEqual(await filtered.json(), items.slice(0, 2));

  for (const query of ['?priority=URGENT', '?priority=', '?priority=HIGH&priority=LOW']) {
    const invalid = await request(query);
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error);
  }
});

test('POST создаёт покупку и проверяет входные данные', async (t) => {
  const { request, url } = await startApi(t);

  const response = await request('', 'POST', { item_name: '  Чай  ', priority: 'HIGH' });
  assert.equal(response.status, 201);
  const item = await response.json();
  assert.equal(item.item_name, 'Чай');
  assert.equal(item.priority, 'HIGH');
  assert.equal(item.purchased, false);
  assert.ok(Number.isInteger(item.id));
  assert.ok(Number.isFinite(Date.parse(item.updated_at)));

  const purchased = await request('', 'POST', {
    item_name: 'Кофе', priority: 'MEDIUM', purchased: true
  });
  assert.equal(purchased.status, 201);
  assert.equal((await purchased.json()).purchased, true);

  for (const body of [
    { item_name: '   ', priority: 'LOW' },
    { item_name: 'Яблоко', priority: 'URGENT' },
    { item_name: 'Яблоко' },
    { item_name: 'Яблоко', priority: 'LOW', purchased: 'true' }
  ]) {
    const invalid = await request('', 'POST', body);
    assert.equal(invalid.status, 400);
    assert.ok((await invalid.json()).error);
  }

  const malformed = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  });
  assert.equal(malformed.status, 400);
  assert.ok((await malformed.json()).error);

  assert.equal((await (await request()).json()).length, 2);
});

test('PATCH переключает purchased, обновляет updated_at, DELETE удаляет покупку', async (t) => {
  const { db, request } = await startApi(t);
  const item = createItem(db, { item_name: 'Помидоры', priority: 'HIGH' });
  const suffix = `/${item.id}`;

  const patch = await request(suffix, 'PATCH');
  assert.equal(patch.status, 200);
  const toggled = await patch.json();
  assert.equal(toggled.purchased, true);
  assert.equal(toggled.item_name, item.item_name);
  assert.equal(toggled.priority, item.priority);
  assert.ok(toggled.updated_at > item.updated_at);

  const patchAgain = await request(suffix, 'PATCH');
  assert.equal(patchAgain.status, 200);
  const reverted = await patchAgain.json();
  assert.equal(reverted.purchased, false);
  assert.ok(reverted.updated_at > toggled.updated_at);

  const deleted = await request(suffix, 'DELETE');
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), '');
  assert.deepEqual(await (await request()).json(), []);

  for (const method of ['PATCH', 'DELETE']) {
    assert.equal((await request(suffix, method)).status, 404);
    assert.equal((await request('/invalid', method)).status, 400);
  }
});
