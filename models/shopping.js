const priorities = ['LOW', 'MEDIUM', 'HIGH'];

function toItem(row) {
  return row ? { ...row, purchased: Boolean(row.purchased) } : null;
}

function getItems(db, priority) {
  const orderBy = `ORDER BY CASE priority
    WHEN 'HIGH' THEN 1
    WHEN 'MEDIUM' THEN 2
    WHEN 'LOW' THEN 3
  END, id`;

  const rows = priority === undefined
    ? db.prepare(`SELECT * FROM shopping_items ${orderBy}`).all()
    : db.prepare(`SELECT * FROM shopping_items WHERE priority = ? ${orderBy}`).all(priority);

  return rows.map(toItem);
}

function getItemById(db, id) {
  return toItem(db.prepare('SELECT * FROM shopping_items WHERE id = ?').get(id));
}

function createItem(db, { item_name, priority, purchased = false }) {
  const row = db.prepare(`
    INSERT INTO shopping_items (item_name, priority, purchased)
    VALUES (?, ?, ?)
    RETURNING *
  `).get(item_name, priority, Number(purchased));

  return toItem(row);
}

function togglePurchased(db, id) {
  const row = db.prepare(`
    UPDATE shopping_items
    SET purchased = NOT purchased,
        updated_at = max(
          strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
          strftime('%Y-%m-%dT%H:%M:%fZ', updated_at, '+0.001 seconds')
        )
    WHERE id = ?
    RETURNING *
  `).get(id);

  return toItem(row);
}

function deleteItem(db, id) {
  const result = db.prepare('DELETE FROM shopping_items WHERE id = ?').run(id);
  return result.changes > 0;
}

module.exports = { priorities, getItems, getItemById, createItem, togglePurchased, deleteItem };
