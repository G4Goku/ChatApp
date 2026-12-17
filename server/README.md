# ChatApp server

Express + TypeScript + MongoDB + Socket.io.

## Setup

1. Install Node.js 18+ and have a MongoDB instance (local or Atlas).
2. `npm install`
3. Copy `.env.example` to `.env` and set `MONGO_URL` and `JWT_SECRET`.

## Scripts

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Run `src/server.ts` with reload on change (tsx)  |
| `npm run typecheck` | Type-check without emitting                      |
| `npm run build`     | Compile to `dist/`                               |
| `npm start`         | Run the compiled server from `dist/`             |

## API

All routes are under `/api/chat`. Authenticated routes need `Authorization: Bearer <token>`.

| Method | Path             | Auth | Body                            |
| ------ | ---------------- | ---- | ------------------------------- |
| GET    | `/health`        | no   |                                 |
| POST   | `/user/register` | no   | `{ userName, email, password }` |
| POST   | `/user/login`    | no   | `{ email, password }`           |
| GET    | `/user/me`       | yes  |                                 |

`register` and `login` return `{ message, token, user }`. Passwords must be 8–128 characters.
