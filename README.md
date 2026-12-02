# Лабораторная работа №7. Работа с базой данных (SQLite) и CRUD-операции

**Вариант 17 — список покупок (приоритет и статус).** REST API на Express для хранения списка покупок в SQLite. Записи сортируются по приоритету: HIGH, MEDIUM, LOW.

## Запуск

Нужны Node.js 22.13 или новее и npm. В папке репозитория выполни:

```bash
npm ci
npm run migrate
npm run seed
npm start
```

- `npm run migrate` создаёт базу `data/shopping.sqlite` и таблицу `shopping_items`. Повторный запуск сохраняет существующие данные.
- `npm run seed` добавляет 12 демонстрационных покупок с различными приоритетами и статусами. Повторный запуск не добавляет дубликаты по названию.
- `npm start` запускает сервер на `http://localhost:3000` и при необходимости выполняет миграцию.
- `npm test` проверяет миграцию, заполнение БД, CRUD-маршруты, сортировку, фильтрацию и обработку ошибок.

По умолчанию используется локальная база. Можно указать другой путь через переменную `DATABASE_PATH` и порт через `PORT`. Файл базы не хранится в Git: его создаёт миграция.

## Таблица shopping_items

| Поле | Тип | Назначение |
| --- | --- | --- |
| `id` | INTEGER | Первичный ключ, автоинкремент |
| `item_name` | TEXT | Название покупки, непустое |
| `priority` | TEXT | LOW, MEDIUM или HIGH |
| `purchased` | BOOLEAN | Статус покупки (по умолчанию false) |
| `updated_at` | TEXT | Время последнего изменения в UTC (ISO 8601) |

SQLite хранит логические значения как 0 и 1, API возвращает их как `false` и `true`.

## Маршруты API

| Метод | Маршрут | Действие |
| --- | --- | --- |
| GET | `/api/shopping` | Получить список покупок (200) |
| GET | `/api/shopping?priority=HIGH` | Фильтрация по приоритету (200) |
| POST | `/api/shopping` | Создать покупку (201) |
| PATCH | `/api/shopping/:id` | Переключить `purchased` и обновить `updated_at` (200) |
| DELETE | `/api/shopping/:id` | Удалить покупку (204) |

Примеры запросов:

```bash
curl 'http://localhost:3000/api/shopping?priority=HIGH'

curl -X POST http://localhost:3000/api/shopping \
  -H 'Content-Type: application/json' \
  -d '{"item_name":"Апельсины","priority":"HIGH","purchased":false}'

curl -X PATCH http://localhost:3000/api/shopping/1

curl -X DELETE http://localhost:3000/api/shopping/1
```

`POST` принимает обязательные `item_name` и `priority`, необязательное логическое поле `purchased`. `PATCH` не требует тела запроса: он меняет текущий статус на противоположный. Неизвестный приоритет или некорректные данные возвращают 400, отсутствующая покупка — 404.

## Структура проекта

- `server.js` — запуск Express и подключение маршрутов.
- `routes/shopping.js` — обработчики запросов и валидация.
- `models/shopping.js` — CRUD-функции для SQLite.
- `database.js` — подключение к базе.
- `migrate.js` — создание базы и таблицы.
- `seed.js` — генерация и запись демонстрационных данных.
- `test/shopping.test.js` — автоматические проверки.
