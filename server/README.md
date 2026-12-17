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

### Users

| Method | Path                | Auth | Body / query                    |
| ------ | ------------------- | ---- | ------------------------------- |
| GET    | `/health`           | no   |                                 |
| POST   | `/user/register`    | no   | `{ userName, email, password }` |
| POST   | `/user/login`       | no   | `{ email, password }`           |
| GET    | `/user/me`          | yes  |                                 |
| GET    | `/user/search?q=`   | yes  | partial user name, or an exact email |

`register` and `login` return `{ message, token, user }`. Passwords must be 8–128 characters.
Other users are only ever shown as `{ _id, userName }`; emails are never returned for them.

### Conversations and messages

| Method | Path                                 | Body / query                                  | Returns |
| ------ | ------------------------------------ | --------------------------------------------- | ------- |
| GET    | `/conversation`                      |                                               | `{ conversations }`, most recently active first |
| POST   | `/conversation/direct`               | `{ userId }`                                  | `{ conversation }`: the existing one-to-one chat, or a new one |
| POST   | `/conversation/group`                | `{ name, memberIds }` (at least 2 others)     | `{ conversation }` (201); the creator becomes `admin` |
| GET    | `/conversation/:id`                  |                                               | `{ conversation }` |
| GET    | `/conversation/:id/messages`         | `?limit=30&before=<messageId>`                | `{ messages, hasMore }`, oldest to newest |
| POST   | `/conversation/:id/messages`         | `{ text }` (1–2000 chars)                     | `{ message }` (201) |

All conversation routes need a token. A conversation you are not in returns 404.
To load older messages, pass the `_id` of the oldest message you have as `before`.
