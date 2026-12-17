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
| `npm run test:e2e`  | Build, then run the API and socket end-to-end tests against a temporary in-memory MongoDB (no setup needed; the first run downloads a MongoDB binary) |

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

## Real-time (Socket.io)

Connect with the same token as the REST API:

```js
const socket = io('http://localhost:5000', { auth: { token } });
socket.on('connect_error', (err) => console.log(err.message)); // "Authentication required" / "Invalid or expired token"
```

Each connection joins its user's room, so every open tab receives events, and nothing needs to be "joined" per chat.
Event payload types are in [src/socket/types.ts](src/socket/types.ts).

**Client → server**

| Event            | Payload                      | Ack                                       |
| ---------------- | ---------------------------- | ----------------------------------------- |
| `message:send`   | `{ conversationId, text }`   | `{ ok: true, message }` or `{ ok: false, error }` |
| `typing:start`   | `{ conversationId }`         | none; resend at most every ~3 s while typing |
| `typing:stop`    | `{ conversationId }`         | none                                      |
| `presence:query` | `{ userIds }`                | `{ ok: true, online: [userId] }` (contacts only) |

**Server → client**

| Event              | Payload                                              | When |
| ------------------ | ---------------------------------------------------- | ---- |
| `message:new`      | `{ message }`                                        | A message in one of your conversations, including your own (sent over the socket or REST). De-duplicate by `message._id`. |
| `conversation:new` | `{ conversation }`                                   | Someone else created a direct chat or group that includes you |
| `typing`           | `{ conversationId, userId, userName, isTyping }`     | Another participant started/stopped typing; also cleared when they send or disconnect |
| `presence:init`    | `{ online: [userId] }`                               | Once, right after connecting: your contacts who are online |
| `presence`         | `{ userId, online, lastSeen? }`                      | A contact's first tab opened or last tab closed |

"Contacts" are people you share at least one conversation with; nobody else learns whether you're online.
Online status is kept in the server's memory, which is correct for one server process. Running several
instances would need the Socket.io Redis adapter and a shared presence store.
