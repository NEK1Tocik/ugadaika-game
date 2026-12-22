# Угадай-ка

![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5%2F7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Embedded-003B57?style=flat-square&logo=sqlite&logoColor=white)

Интерактивная детективная веб-игра с виртуальным ведущим **Шерлоком-Битом**. Игровые партии строятся на двоичном поиске, теории информации и пошаговой дедукции, а мета-прогрессия объединяет коллекционную картотеку, ежедневные расследования, ранги и рейтинг сыщиков.

---

## Ключевые возможности

- **3 игровых режима**:
  - **«Классический»** — угадывание загаданного объекта по 5 двоичным карточкам с весами `16, 8, 4, 2, 1`.
  - **«Детектив»** — адаптивный диалог с выбором вопросов по признакам, поддержкой ответа «Не знаю» без исключения вариантов, подтверждением/отклонением версий и обработкой противоречий.
  - **«Угадай по подсказкам»** — обратная игра, в которой загадку загадывает Шерлок-Бит, открывая до 4 последовательных улик и принимая ответы с учётом опечаток регистра и `ё`/`е`.
- **3 категории и 93 объекта**: «Животные», «Города» и «Имена» (по 31 уникальному объекту с описаниями, фактами и собственными векторными SVG-постерами в `frontend/public/illustrations/`).
- **Мета-геймплей и прогрессия**:
  - **«Картотека дел»** — коллекция из 93 досье (засекреченные объекты скрыты от спойлеров до первого раскрытия).
  - **Ранги и XP** — 6 званий сыщика (от *«Стажёра бюро»* на `0 XP` до *«Легенды сыска»* от `2200 XP`).
  - **«Дело дня»** — ежедневное расследование с серией победных дней, таймером до полуночи и копированием результата без спойлеров.
  - **«Зал славы»** — публичный рейтинг зарегистрированных сыщиков с сортировкой по опыту (`XP`), картотеке и точности (`win_rate`), а также статистика и 8 достижений.
- **Разбор алгоритма дедукции**: визуализация 5-битной маски и уравнения сложения в Классическом режиме и воронки сужения кандидатов с информационным выигрышем в битах в режиме «Детектив».
- **Паттерн Guest First**: мгновенный старт без регистрации, необязательная авторизация на JWT (`HS256`) + `bcrypt`, автоматический перенос гостевой статистики, картотеки, достижений и «Дела дня» при создании досье, кастомизация «Удостоверения сыщика».
- **Интерфейс и UX**: дизайн-система «Детективное бюро» (шрифты Rubik и Onest, тактильные объёмные кнопки), светлая и тёмная темы, синтезатор звуков на Web Audio API, клавиатурная навигация (`Keyboard First`), живая печать реплик и конфетти при победе.

---

## Как работают алгоритмы

1. **Двоичный метод («Классический» режим)**  
   В категории 31 объект с номерами `1..31`. На карточку с весом `W` из набора `(16, 8, 4, 2, 1)` попадают объекты, для которых `(id & W) != 0`. Пять ответов «Да»/«Нет» формируют 5-битную двоичную маску, сумма активных весов однозначно восстанавливает загаданный номер.
2. **Информационный выигрыш («Детектив»)**  
   На каждом шаге движок выбирает среди незаданных признаков тот, который делит оставшихся кандидатов максимально близко к `50/50` (минимальный дисбаланс, максимальное снижение энтропии Шеннона). Ответ «Не знаю» помечает вопрос заданным без фильтрации списка, а при несовместимых ответах фиксируется противоречие. Каждый шаг логируется с расчётом информационного выигрыша в битах (`information_gain`).
3. **Детерминированное «Дело дня»**  
   Объект на календарную дату `YYYY-MM-DD` вычисляется стабильно через хэш `sha256(date_key + ":ugadaika-daily")` по общему пулу из 93 объектов. Все игроки получают одно и то же дело в конкретный день независимо от перезапуска сервера.

---

## Технологический стек

| Слой | Технологии |
| --- | --- |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, Uvicorn |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React |
| **Хранилище и безопасность** | SQLite (`ugadaika.db`), PyJWT (`HS256`), `bcrypt` |
| **Инструменты и тесты** | `pytest`, `httpx`, `oxlint`, валидатор каталогов и генератор SVG-постеров |

---

## Структура проекта

```text
ugadaika-game/
├── backend/
│   ├── app/
│   │   ├── data/               # JSON-каталоги (animals.json, cities.json, names.json) и SQLite БД
│   │   ├── engines/            # classic_engine.py, detective_engine.py, hints_engine.py
│   │   ├── models/             # Pydantic-схемы (auth, catalog, daily, game, progression, stats)
│   │   ├── routes/             # REST-роутеры (auth, casebook, categories, classic, daily, detective, hints, leaderboard, stats)
│   │   ├── services/           # catalog_service, auth_service, daily_service, progression_service, storage, container
│   │   └── main.py             # Точка входа FastAPI, CORS и обработчики ошибок
│   ├── scripts/
│   │   ├── generate_illustrations.py  # Генерация 93 SVG-постеров в frontend/public/illustrations/
│   │   └── validate_catalogs.py       # Проверка уникальности признаков, полей JSON и SVG-файлов
│   ├── tests/                  # Автотесты pytest (130 тестов)
│   └── requirements.txt
├── frontend/
│   ├── public/illustrations/   # Сгенерированные SVG-постеры (animals/, cities/, names/)
│   └── src/
│       ├── api/                # Типизированный HTTP-клиент (client.ts)
│       ├── components/         # Header, DetectiveAvatar, модалки (Auth, Profile, Stats, Achievements, Settings, XRay, CheatSheet)
│       ├── context/            # AuthContext (управление гостевым ID и JWT-сессией)
│       ├── screens/            # Home, Category, Mode, ClassicGame, DetectiveGame, HintsGame, DailyCase, Casebook, Leaderboard, Result
│       ├── types/              # TypeScript-контракты API (game.ts)
│       └── utils/              # Web Audio синтезатор (sound.ts), темы, useEscapeKey
├── .gitignore
├── README.md
└── SPEC.md
```

---

## Установка и локальный запуск

### Требования
- **Python 3.11+**
- **Node.js 18+** и **npm**

### 1. Установка зависимостей

```powershell
# Backend
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Frontend (из корня проекта)
cd ..\frontend
npm install
```

### 2. Запуск в режиме разработки (два терминала)

**Терминал 1 — Backend (порт 8000):**
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Терминал 2 — Frontend (порт 5173):**
```powershell
cd frontend
npm run dev
```

### Локальные адреса и конфигурация
- Веб-приложение: `http://localhost:5173` (запросы к `/api/*` проксируются Vite на `http://127.0.0.1:8000`).
- Swagger UI (документация API): `http://127.0.0.1:8000/docs`.
- Проверка состояния сервера: `GET http://127.0.0.1:8000/api/health`.
- Опциональная переменная окружения `UGADAIKA_JWT_SECRET` задаёт секрет подписи JWT-токенов (для локальной разработки предусмотрено стабильное значение по умолчанию).

---

## Обзор REST API

| Группа | Эндпоинты | Назначение |
| --- | --- | --- |
| **Система** | `GET /api/health` | Статус работоспособности API |
| **Каталог** | `GET /api/categories`, `GET /api/categories/{id}/items` | Список категорий, правил режимов и объектов |
| **Классический** | `GET /api/games/classic/{id}/cards`, `POST /api/games/classic/guess` | Получение 5 бинарных карточек и расчёт результата с `xray_trace` |
| **Детектив** | `POST /api/games/detective/start`, `/{sid}/answer`, `/{sid}/confirm` | Сессия вопросов, обработка «Не знаю», подтверждение догадки и лог шагов |
| **Подсказки** | `POST /api/games/hints/start`, `/{sid}/guess`, `/{sid}/next-hint`, `/{sid}/give-up` | Загадывание объекта, проверка текста, открытие улик и сдача |
| **Авторизация** | `POST /api/auth/register`, `POST /api/auth/login`, `GET / PATCH /api/auth/me` | Регистрация с миграцией гостя, вход по JWT и настройка профиля |
| **Статистика и награды** | `POST /api/stats/record`, `GET /api/stats`, `GET /api/achievements`, `POST /api/stats/reset` | Запись партий, расчёт XP/ранга, достижения и изолированный сброс |
| **Картотека** | `GET /api/casebook` | Прогресс коллекции (93 дела) со скрытием спойлеров у закрытых карточек |
| **Дело дня** | `GET /api/daily/today`, `POST /api/daily/today/{guess,next-hint,give-up}` | Ежедневное дело, серия побед и шаринг результата |
| **Рейтинг** | `GET /api/leaderboard` | Зал славы зарегистрированных сыщиков (`sort_by=xp\|casebook\|win_rate`) |

---

## Расширяемость каталогов

Добавление новой категории не требует изменений в игровых движках или фронтенде:

1. Создайте JSON-файл в `backend/app/data/<category_id>.json` (например, `space.json`) с метаданными (`id`, `title`, `description`, `icon`, `accent_color`), словарём `questions` и минимум `31` объектом (`items`) с уникальными `id` и уникальными векторами булевых признаков `traits`.
2. Сгенерируйте векторные постеры для новой категории:
   ```powershell
   backend\.venv\Scripts\python.exe backend\scripts\generate_illustrations.py
   ```
3. Проверьте целостность каталогов, уникальность векторов `traits` и наличие SVG-файлов:
   ```powershell
   backend\.venv\Scripts\python.exe backend\scripts\validate_catalogs.py
   ```

---

## Тестирование и проверка качества

Команды для контрольной проверки репозитория (выполняются из корня проекта, тесты `pytest` — из `backend/`):

```powershell
# 1. Валидация JSON-каталогов (3 категории × 31 объект) и 93 SVG-иллюстраций
backend\.venv\Scripts\python.exe backend\scripts\validate_catalogs.py

# 2. Автотесты Backend (движки, API, SQLite, JWT-авторизация, XP, Дело дня, рейтинг)
Set-Location backend; .\.venv\Scripts\pytest.exe -v

# 3. Линтер Frontend (oxlint)
npm --prefix frontend run lint

# 4. Проверка типов TypeScript и сборка production-бандла
npm --prefix frontend run build
```

Актуальные результаты проверок:
- `validate_catalogs.py` — 3 категории, по 31 уникальному вектору признаков и 31 SVG-файлу в каждой (`93/93`, код выхода `0`).
- `pytest -v` — **130 passed** (код выхода `0`).
- `npm --prefix frontend run lint` — **0 warnings, 0 errors** на 36 файлах.
- `npm --prefix frontend run build` — чистая сборка `tsc -b && vite build` без ошибок.
