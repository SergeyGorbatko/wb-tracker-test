# WB Tracker — Парсер тарифов Wildberries

Приложение для автоматического сбора тарифов Wildberries API и экспорта в Google Sheets.

## 📋 Описание

Сервис каждый час:

1. Запрашивает актуальные тарифы из [WB API](https://common-api.wildberries.ru/api/v1/tariffs/box)
2. Сохраняет данные в PostgreSQL
3. Экспортирует новые тарифы в Google Sheets (таблица `stocks_coefs`)

## 🚀 Быстрый старт

### 1. Запуск через Docker

```bash
# Запустить всё (БД + приложение)
docker compose up -d --build

# Просмотр логов
docker compose logs -f app

# Остановить
docker compose down
```

### 2. Локальная разработка

```bash
# Установить зависимости
npm install

# Запустить БД
docker compose up -d postgres

# Применить миграции
npm run knex:dev migrate latest

# Запустить сидеры (тестовые данные)
npm run knex:dev seed run

# Запустить приложение в режиме разработки
npm run dev
```

## ⚙️ Настройка

### Переменные окружения

| Переменная                     | Описание                         | По умолчанию  |
| ------------------------------ | -------------------------------- | ------------- |
| `POSTGRES_HOST`                | Хост PostgreSQL                  | `localhost`   |
| `POSTGRES_PORT`                | Порт PostgreSQL                  | `5432`        |
| `POSTGRES_DB`                  | Имя базы данных                  | `postgres`    |
| `POSTGRES_USER`                | Пользователь БД                  | `postgres`    |
| `POSTGRES_PASSWORD`            | Пароль БД                        | `postgres`    |
| `APP_PORT`                     | Порт приложения                  | `5000`        |
| `WB_API_KEY`                   | API ключ Wildberries             | —             |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Email сервисного аккаунта Google | —             |
| `GOOGLE_PRIVATE_KEY`           | Приватный ключ Google            | —             |
| `LOG_LEVEL`                    | Уровень логирования              | `info`        |
| `NODE_ENV`                     | Среда выполнения                 | `development` |

### Настройка Google Sheets

Для экспорта тарифов в Google Sheets:

1. Создайте сервисный аккаунт в [Google Cloud Console](https://console.cloud.google.com/)
2. Скачайте JSON-ключ
3. Добавьте email сервисного аккаунта в доступы вашей Google Таблицы
4. Укажите `GOOGLE_SERVICE_ACCOUNT_EMAIL` и `GOOGLE_PRIVATE_KEY` в `.env`

## 📁 Структура проекта

```
src/
├── app.ts                 # Точка входа, Cron-задачи
├── services/
│   ├── tariff-service.ts  # Логика работы с тарифами
│   └── google-sheets.ts   # Экспорт в Google Sheets
├── postgres/
│   ├── migrations/        # Миграции БД
│   └── seeds/             # Сидеры (тестовые данные)
├── config/
│   ├── env/               # Валидация env-переменных
│   └── knex/              # Конфигурация Knex
├── errors/                # Кастомные классы ошибок
├── types/                 # TypeScript типы
└── utils/                 # Утилиты (logger, knex)
```

## 🛠 Команды

### Разработка

```bash
npm run dev              # Запуск в режиме разработки (nodemon)
npm run watch:build      # Сборка TypeScript в фоне
```

### База данных

```bash
npm run knex:dev migrate latest    # Применить миграции
npm run knex:dev migrate rollback  # Откатить миграцию
npm run knex:dev seed run          # Запустить сидеры
npm run knex:dev migrate make <name>  # Создать миграцию
npm run knex:dev seed make <name>     # Создать сидер
```

### Тесты

```bash
npm test              # Запустить тесты
npm run test:watch    # Тесты в режиме watch
npm run test:coverage # Тесты с покрытием
```

### Сборка и продакшен

```bash
npm run build         # Сборка TypeScript
npm run start         # Запуск продакшен-версии
npm run tsc:check     # Проверка типов
```

## 🗄 База данных

### Таблицы

**tariffs** — данные о тарифах

| Колонка          | Тип       | Описание               |
| ---------------- | --------- | ---------------------- |
| `id`             | integer   | Primary key            |
| `record_date`    | date      | Дата записи тарифа     |
| `dt_next_box`    | string    | Дата следующей коробки |
| `dt_till_max`    | string    | Максимальная дата      |
| `box_delivery_*` | string    | Параметры доставки     |
| `box_storage_*`  | string    | Параметры хранения     |
| `geo_name`       | string    | Город                  |
| `warehouse_name` | string    | Склад                  |
| `created_at`     | timestamp | Дата создания          |
| `updated_at`     | timestamp | Дата обновления        |

**spreadsheets** — список Google Sheets для экспорта

| Колонка          | Тип    | Описание               |
| ---------------- | ------ | ---------------------- |
| `spreadsheet_id` | string | ID Google Таблицы (PK) |

### Индексы

- `idx_tariffs_record_date` — для быстрого поиска по дате

## 🧪 Тестирование

```bash
# Запустить все тесты
npm test

# Запустить с покрытием
npm run test:coverage
```

Тесты покрывают:

- ✅ `fetchTariffs` — получение данных из API
- ✅ `saveTariffs` — сохранение в БД
- ✅ `exportToGoogleSheets` — экспорт в таблицы
- ✅ `runTariffJob` — полный цикл работы

## 📊 Мониторинг

### Логи

Логи пишутся в:

- Консоль (для Docker)
- Файл `logs/app.log` (ротация: 10MB, 3 файла)

Категории логов:

- `api` — запросы к WB API
- `db` — операции с БД
- `job` — выполнение Cron-задач
- `error` — ошибки

## 🔧 Troubleshooting

### Ошибка подключения к БД

```bash
# Проверить, запущен ли контейнер
docker compose ps

# Проверить логи PostgreSQL
docker compose logs postgres
```

### Ошибка Google Sheets

1. Проверьте правильность `GOOGLE_SERVICE_ACCOUNT_EMAIL`
2. Убедитесь, что ключ в правильном формате (с `\n`)
3. Проверьте доступы к таблице

### Миграции не применяются

```bash
# Откатить и применить заново
npm run knex:dev migrate rollback
npm run knex:dev migrate latest
```

## 📦 Зависимости

| Зависимость | Версия   | Назначение           |
| ----------- | -------- | -------------------- |
| axios       | ^1.13.5  | HTTP-клиент для API  |
| cron        | ^4.4.0   | Планировщик задач    |
| knex        | ^3.0.1   | Query builder для БД |
| googleapis  | ^144.0.0 | Google Sheets API    |
| dayjs       | ^1.11.19 | Работа с датами      |
| zod         | ^3.23.8  | Валидация схем       |
| log4js      | ^6.9.1   | Логирование          |
| pg          | ^8.11.3  | PostgreSQL драйвер   |
