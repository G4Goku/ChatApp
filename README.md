# ChatApp

A real-time messaging app with direct and group chats, live typing indicators and online status.
Built with React, Node.js, TypeScript, MongoDB and Socket.io.

![A group chat planning a weekend hike, with one person typing and an unread message from another](docs/screenshots/group-chat.png)

## What it does

- **Messages arrive instantly** over WebSockets, on every tab you have open.
- **Direct and group conversations.** Find people by name or exact email and start a chat in two clicks.
- **See who's around.** Typing indicators, online status and "last seen", shown only to people you chat with.
- **Never lose your place.** Unread counts, paginated history, and automatic catch-up after a dropped connection.
- **Works on any screen.** On a phone, the conversation list and the chat take turns filling the screen.

| Phone: conversations | Phone: chat | Starting a group |
| --- | --- | --- |
| ![Conversation list on a phone](docs/screenshots/mobile-list.png) | ![Direct chat on a phone, showing the other person online](docs/screenshots/mobile-chat.png) | ![New group dialog with two people selected](docs/screenshots/new-group.png) |

## Tech stack

| Layer     | Technologies |
| --------- | ------------ |
| Frontend  | React 18, React Router, Socket.io client, Axios, hand-written CSS with design tokens |
| Backend   | Node.js, Express, TypeScript (strict mode), Socket.io |
| Database  | MongoDB with Mongoose |
| Security  | JWT authentication, bcrypt password hashing, Joi input validation |
| Testing   | End-to-end tests against an in-memory MongoDB, Jest unit tests |

## Architecture

```mermaid
flowchart LR
    subgraph Browser["React client"]
        UI[Components] --> State[Chat state + reducer]
        State --> REST[Axios]
        State --> WS[Socket.io client]
    end
    subgraph Server["Node.js server"]
        API[Express routes] --> Services
        Sockets[Socket.io handlers] --> Services
        Services --> Models[Mongoose models]
    end
    REST -- "HTTP + JWT" --> API
    WS <-- "WebSocket + JWT" --> Sockets
    Models --> DB[(MongoDB)]
```

REST handles everything that loads data: sign-in, conversation lists, message history and search.
The socket carries everything live: new messages, typing, presence and new conversations. Both call
the same service layer, so a message sent either way is validated, stored and delivered identically.

How a message gets from Maya to the group:

```mermaid
sequenceDiagram
    participant M as Maya's browser
    participant S as Server
    participant DB as MongoDB
    participant O as Everyone in the chat
    M->>S: message:send { conversationId, text }
    S->>S: Validate input, check Maya is a member
    S->>DB: Save message, update conversation
    S-->>O: message:new (to each member's personal room)
    S-->>M: Acknowledge with the saved message
```

## Engineering decisions

**A room per user, not per conversation.** Every connection joins a room named after its user, and
messages are sent to the rooms of the conversation's members. Every open tab receives messages,
nobody has to "join" a chat, and a brand-new conversation works immediately.

**One direct chat per pair of people, even under a race.** Each direct conversation stores a unique
key made from both user ids, sorted. If both people start a chat at the same instant, the database
rejects the duplicate and both requests return the same conversation. The tests send parallel
requests to prove it.

**Cursor pagination.** Older messages load by message id ("everything before this one") rather than
by page number, so new messages arriving while you scroll never shift or duplicate a page.

**Private by default.**
- Requests for a conversation you're not in return "not found", so the server doesn't confirm that it exists.
- Online status goes only to people who share a conversation with you.
- Other users' email addresses are never returned.
- Searching by email requires the full address, so the search can't be used to collect a list of emails.

**One set of rules for REST and sockets.** Both use the same validation schemas, and the server
declares every socket event and its payload as TypeScript types, so the compiler catches mismatches.

**Built to survive real networks.**
- After reconnecting, the client reloads the conversations and the open chat, so nothing sent in the meantime is lost.
- If the socket is down, sending falls back to REST.
- Typing indicators expire on their own if a "stopped typing" signal is lost.
- Duplicate deliveries are ignored by message id.

**A subtle bug, avoided.** Socket.io treats an empty list of rooms as "send to everyone". The server
never emits without recipients, so a user with no conversations can't accidentally broadcast their
online status to every connected user.

**Accessible.**
- Everything works from the keyboard, with a visible focus outline.
- Screen readers get labels for icon buttons and announcements for new messages.
- The only animation, the typing dots, stops when the system asks for reduced motion.

## Testing

| Suite | What it covers | Command |
| --- | --- | --- |
| API end-to-end (41 checks) | User search, direct and group chats (including simultaneous creation), permissions, validation, pagination, conversation order | `cd server && npm run test:e2e` |
| Socket end-to-end (33 checks) | Socket sign-in, live delivery, multiple tabs, typing, presence, "last seen", outsiders and bad input | (same command) |
| Client unit tests | Date formatting, "last seen" text, message grouping | `cd client && npm test` |

The end-to-end suites start the real server against a temporary in-memory MongoDB and talk to it over
real HTTP and WebSocket connections, so they need no setup.

## Run it locally

You need Node.js 18 or later and a MongoDB database (local, or a free MongoDB Atlas cluster).

```bash
# 1. Server
cd server
npm install
cp .env.example .env    # then set MONGO_URL and JWT_SECRET
npm run dev             # http://localhost:5000

# 2. Client, in a second terminal
cd client
npm install
npm start               # http://localhost:3000
```

Create two accounts in two browser windows to chat with yourself.
The full API and socket event reference is in [server/README.md](server/README.md), and the client's
structure is described in [client/README.md](client/README.md).

## Project structure

```
ChatApp/
├── server/                 Express + Socket.io API (TypeScript)
│   ├── src/
│   │   ├── routes/         REST endpoints
│   │   ├── controller/     Request handling
│   │   ├── service/        Business rules shared by REST and sockets
│   │   ├── model/          Mongoose schemas and indexes
│   │   ├── socket/         Real-time events, presence tracking, typed event contracts
│   │   └── middleware/     JWT auth and input validation
│   └── test/e2e/           End-to-end test runner and suites
├── client/                 React app
│   └── src/
│       ├── chat/           Socket connection, chat state, formatting helpers
│       ├── components/     Sidebar, chat window, message list, composer, dialogs
│       └── pages/          Sign-in and chat pages
└── docs/screenshots/
```

## What's next

- Read receipts, and editing or deleting messages
- Image and file attachments
- Horizontal scaling: Socket.io's Redis adapter and a shared presence store (presence is in memory today, which suits one server process)
- Sign-in tokens in httpOnly cookies instead of `localStorage`
- Move the client build from Create React App to Vite
- A hosted demo

## Author

Gokul Suresh, [github.com/G4Goku](https://github.com/G4Goku)
