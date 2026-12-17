import { ChatServer, ServerToClientEvents } from './types';

/**
 * Pushes events to users from anywhere in the app (socket handlers and REST controllers).
 * Every connection joins its user's room, so emitting to a user reaches all of their open tabs.
 */

let io: ChatServer | null = null;

export const setServer = (server: ChatServer) => {
    io = server;
};

export const userRoom = (userId: string) => `user:${userId}`;

/** Mongoose documents → the same plain JSON the REST API sends. */
export const toPlain = (doc: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(doc));

const emitToUsers = <E extends keyof ServerToClientEvents>(
    userIds: string[],
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
) => {
    // Socket.io treats an empty room list as "everyone", so never emit without recipients.
    if (!io || userIds.length === 0) return;
    io.to(userIds.map(userRoom)).emit(event, ...args);
};

export const notifyNewMessage = (participantIds: string[], message: unknown) =>
    emitToUsers(participantIds, 'message:new', { message: toPlain(message) });

export const notifyNewConversation = (userIds: string[], conversation: unknown) =>
    emitToUsers(userIds, 'conversation:new', { conversation: toPlain(conversation) });

export const notifyTyping = (userIds: string[], payload: Parameters<ServerToClientEvents['typing']>[0]) =>
    emitToUsers(userIds, 'typing', payload);

export const notifyPresence = (userIds: string[], payload: Parameters<ServerToClientEvents['presence']>[0]) =>
    emitToUsers(userIds, 'presence', payload);
