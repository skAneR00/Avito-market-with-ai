# Кабинет продавца Авито — тестовое задание

Интерфейс личного кабинета продавца с просмотром и редактированием объявлений. LLM - Giga Chat

## Стек

- React 18 + TypeScript
- Vite
- Ant Design
- Zustand (UI/filters state)
- TanStack Query + Axios

## Быстрый старт

### 1) Запуск backend

```bash
cd backend
npm i
npm start
```

Сервер стартует на `http://localhost:8080`.

### 2) Запуск frontend

```bash
cd frontend
npm i
npm run dev
```

Фронтенд будет доступен на `http://localhost:5173`.

По умолчанию используется прокси `/api -> http://localhost:8080` (см. `frontend/vite.config.ts`).
Если нужно, можно переопределить API через переменную окружения:

```bash
VITE_API_BASE_URL=http://localhost:8080 npm run dev
```

## AI-интеграция (GigaChat)

AI-функции подключены через backend-прокси к GigaChat:
- «Узнать рыночную цену»
- «Придумать/улучшить описание»

### Настройка

1. Скопируйте пример окружения:
```bash
cp backend/.env.example backend/.env
```

2. Заполните `GIGACHAT_AUTH_KEY` (Basic ключ авторизации).

3. Запустите backend:
```bash
cd backend
npm start
```

Backend сам получает Access Token (действует ~30 минут) и кэширует его.

Если в локальной среде возникают TLS ошибки при запросе токена, можно временно добавить:
```
GIGACHAT_INSECURE=true
```
Это отключит проверку сертификата только для локальной разработки.

## Принятые решения

- В ответе `GET /items` дополнительно возвращается `id`, чтобы обеспечить переход на детальную карточку. Изменение реализовано в `backend/server.ts`.
- Сортировка реализована по дате публикации и названию (поддерживается API). Сортировку по цене не включал, так как серверная часть её не поддерживает.
- AI-интеграция реализована через backend-прокси к GigaChat, чтобы не раскрывать ключи на фронтенде.
- Сервер теперь корректно читает переменную `PORT` (и `port`) при запуске.

## Скрипты

Frontend:
- `npm run dev` — dev-сервер
- `npm run build` — сборка
- `npm run preview` — предпросмотр сборки
- `npm run lint` — ESLint
- `npm run format` — Prettier

Backend:
- `npm start` — запуск сервера
