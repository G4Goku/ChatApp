import { Server, Socket } from 'socket.io';

/** Plain JSON, the same shape the REST API returns. */
type Json = Record<string, unknown>;

export type Ack<T extends object = object> = (response: ({ ok: true } & T) | { ok: false; error: string }) => void;

export interface ClientToServerEvents {
    /** Send a message. The ack returns the saved message; everyone in the conversation also gets `message:new`. */
    'message:send': (payload: { conversationId: string; text: string }, ack?: Ack<{ message: Json }>) => void;
    /** Tell the other participants you are typing. Clients should resend at most every ~3 s while typing. */
    'typing:start': (payload: { conversationId: string }) => void;
    'typing:stop': (payload: { conversationId: string }) => void;
    /** Which of these users are online. Only people you share a conversation with are reported. */
    'presence:query': (payload: { userIds: string[] }, ack: Ack<{ online: string[] }>) => void;
}

export interface ServerToClientEvents {
    /** A new message in one of your conversations (also sent to the sender's own connections). */
    'message:new': (payload: { message: Json }) => void;
    /** Someone started a conversation that includes you. */
    'conversation:new': (payload: { conversation: Json }) => void;
    'typing': (payload: { conversationId: string; userId: string; userName: string; isTyping: boolean }) => void;
    /** A contact came online or went offline. */
    'presence': (payload: { userId: string; online: boolean; lastSeen?: string }) => void;
    /** Sent once after connecting: which of your contacts are online right now. */
    'presence:init': (payload: { online: string[] }) => void;
}

export type InterServerEvents = Record<string, never>;

export interface SocketData {
    userId: string;
    userName: string;
    /** Conversations this connection is currently typing in, with their participant ids. */
    typingIn: Map<string, string[]>;
}

export type ChatServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
export type ChatSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
