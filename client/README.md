# ChatApp client

React app for ChatApp: sign in, see your conversations, and chat in real time with typing indicators
and online status. Talks to the server in [`../server`](../server).

## Run it

1. Start the server (see [server/README.md](../server/README.md)). It must allow this app's address in `CLIENT_URL`
   (default `http://localhost:3000`).
2. `npm install`
3. `npm start`, then open http://localhost:3000.

The server address comes from `REACT_APP_SERVER_URL` in `.env` (default `http://localhost:5000`).
Put local overrides in `.env.local`.

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm start`     | Dev server with reload on change     |
| `npm test`      | Unit tests (Jest)                    |
| `npm run build` | Production build into `build/`       |

## Where things are

| Path                         | What it holds |
| ---------------------------- | ------------- |
| `src/api/`                   | Axios client (adds the token, signs out on 401) and one function per endpoint |
| `src/auth/AuthProvider.js`   | Signed-in user and token; token kept in `localStorage` |
| `src/chat/ChatProvider.js`   | The Socket.io connection and all chat actions (send, typing, start chat) |
| `src/chat/chatReducer.js`    | Chat state: conversations, messages per conversation, typing, online, unread |
| `src/chat/format.js`         | Dates, "last seen", message grouping (unit tested) |
| `src/components/`            | Sidebar, chat window, message list, composer, new chat dialog |
| `src/pages/`                 | Sign in / register, and the main chat page |
| `src/styles/app.css`         | All styles; design tokens at the top |

## Behaviour worth knowing

- Messages are sent over the socket. If the socket is down, the app falls back to the REST endpoint.
- After a reconnect the app reloads the conversation list and the open conversation, so nothing missed is lost.
- Typing signals are sent at most every 3 seconds and stop after 2.5 seconds without a keystroke. A typing
  indicator that isn't refreshed disappears after 6 seconds.
- On screens narrower than 760px the list and the conversation are shown one at a time.
