# Угадай-ка

Интерактивная интеллектуальная веб-игра с виртуальным персонажем-детективом. Подробное техническое описание зафиксировано в [SPEC.md](./SPEC.md).

## Структура проекта

```text
ugadaika-game/
├── backend/          # FastAPI, Pydantic v2, SQLite, pytest
│   ├── app/
│   │   ├── data/     # JSON-каталоги категорий
│   │   ├── engines/  # Игровые движки
│   │   ├── models/   # Pydantic-схемы и модели БД
│   │   ├── routes/   # API-эндпоинты
│   │   ├── services/ # Бизнес-логика, статистика, достижения
│   │   └── main.py   # Точка входа FastAPI
│   ├── tests/        # Автотесты pytest
│   └── requirements.txt
├── frontend/         # React 18+, TypeScript, Vite, Tailwind CSS, Framer Motion
├── .gitignore
├── README.md
└── SPEC.md
```

## Локальный запуск

### 1. Backend (FastAPI + Uvicorn)

В папке `backend`:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Проверка healthcheck: `http://127.0.0.1:8000/api/health`  
Документация Swagger UI: `http://127.0.0.1:8000/docs`

Запуск тестов:

```powershell
cd backend
.\.venv\Scripts\pytest
```

### 2. Frontend (Vite + React)

В новом терминале из папки `frontend`:

```powershell
cd frontend
npm run dev
```

Приложение будет доступно по адресу `http://localhost:5173`. Запросы к `/api/*` автоматически проксируются на `http://127.0.0.1:8000`.

Сборка production-бандла:

```powershell
cd frontend
npm run build
```
