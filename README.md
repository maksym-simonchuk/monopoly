# Київський магнат

Настільна гра про нерухомість Києва для 2–5 гравців у браузері, в реальному часі. Працює на ПК і телефоні.

## Запуск

```sh
npm install
npm run dev        # сервер :3000 + клієнт Vite :5173
```

Відкрий http://localhost:5173, створи кімнату й надішли друзям посилання.

## Перевірки

```sh
npm run typecheck && npm test && npm run build
```

## Прод

```sh
npm run build && npm start   # http://localhost:3000
fly deploy                    # Dockerfile + fly.toml, одна машина
```

Кімнати живуть у пам'яті сервера: рестарт обриває поточні ігри.

## Будова

- `packages/engine` — правила гри, чистий reducer без I/O
- `packages/server` — Socket.IO, кімнати, таймери (5 хв на хід, 10 с на ставку, 2 хв на повернення)
- `packages/client` — React + Vite

Фото — Wikimedia Commons, вільні ліцензії, автори на сторінці `/credits`.
