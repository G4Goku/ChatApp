import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import { env } from '../config/env';
import authService from '../service/auth.service';
import conversationService from '../service/conversation.service';
import messageService from '../service/message.service';
import User from '../model/user.model';
import HttpError from '../utils/httpError';
import constants from '../utils/constants';
import { conversationSchemas } from '../middleware/validation/conversation.validation';
import { presence } from './presence';
import { notifyNewMessage, notifyPresence, notifyTyping, setServer, toPlain, userRoom } from './realtime';
import { Ack, ChatServer, ChatSocket } from './types';

/** Client-safe error text: our own HttpErrors pass through, anything else is logged and hidden. */
const errorMessage = (error: unknown) => {
    if (error instanceof HttpError) return error.message;
    console.error(error);
    return constants.INTERNAL_ERROR;
};

/** Socket.io makes the ack optional on the client side; replies go nowhere if it wasn't given. */
const replyWith = <T extends object>(ack: Ack<T> | undefined): Ack<T> =>
    (typeof ack === 'function' ? ack : () => undefined);

/** Accepts the JWT from `io(url, { auth: { token } })`, or an `Authorization: Bearer` header. */
const authenticate = async (socket: ChatSocket, next: (err?: Error) => void) => {
    const header = socket.handshake.headers.authorization;
    const token = (socket.handshake.auth?.token as string | undefined)
        ?? (header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined);
    if (!token) return next(new Error(constants.UNAUTHORIZED));

    try {
        const userId = authService.verifyToken(token).sub;
        const user = userId ? await authService.getUserById(userId) : null;
        if (!user) return next(new Error(constants.INVALID_TOKEN));
        socket.data.userId = user.id;
        socket.data.userName = user.userName;
        socket.data.typingIn = new Map();
        return next();
    } catch {
        return next(new Error(constants.INVALID_TOKEN));
    }
};

const setTyping = (socket: ChatSocket, conversationId: string, participantIds: string[], isTyping: boolean) => {
    const { userId, userName, typingIn } = socket.data;
    if (isTyping) typingIn.set(conversationId, participantIds);
    else typingIn.delete(conversationId);
    const others = participantIds.filter((id) => id !== userId);
    notifyTyping(others, { conversationId, userId, userName, isTyping });
};

const registerHandlers = (socket: ChatSocket) => {
    const { userId } = socket.data;

    socket.on('message:send', async (payload, ack) => {
        const reply = replyWith(ack);
        const { error, value } = conversationSchemas.socketSendMessage.validate(payload ?? {});
        if (error) return reply({ ok: false, error: error.details[0].message });

        try {
            const { message, participantIds } = await messageService.sendMessage(value.conversationId, userId, value.text);
            notifyNewMessage(participantIds, message);
            if (socket.data.typingIn.has(value.conversationId)) {
                setTyping(socket, value.conversationId, participantIds, false);
            }
            return reply({ ok: true, message: toPlain(message) });
        } catch (err) {
            return reply({ ok: false, error: errorMessage(err) });
        }
    });

    const onTyping = (isTyping: boolean) => async (payload: { conversationId: string }) => {
        const { error, value } = conversationSchemas.socketTyping.validate(payload ?? {});
        if (error) return;
        try {
            const participantIds = await conversationService.assertParticipant(value.conversationId, userId);
            setTyping(socket, value.conversationId, participantIds, isTyping);
        } catch (err) {
            // Not a participant (or bad id): typing is best-effort, so drop it silently.
            if (!(err instanceof HttpError)) console.error(err);
        }
    };
    socket.on('typing:start', onTyping(true));
    socket.on('typing:stop', onTyping(false));

    socket.on('presence:query', async (payload, ack) => {
        const reply = replyWith(ack);
        const { error, value } = conversationSchemas.socketPresenceQuery.validate(payload ?? {});
        if (error) return reply({ ok: false, error: error.details[0].message });
        try {
            const contacts = new Set(await conversationService.contactIdsOf(userId));
            const online = (value.userIds as string[]).filter((id) => contacts.has(id) && presence.isOnline(id));
            return reply({ ok: true, online });
        } catch (err) {
            return reply({ ok: false, error: errorMessage(err) });
        }
    });

    socket.on('disconnect', async () => {
        // Anyone still seeing "typing…" from this connection should stop.
        for (const [conversationId, participantIds] of socket.data.typingIn) {
            setTyping(socket, conversationId, participantIds, false);
        }

        if (!presence.remove(userId, socket.id)) return; // other tabs still open
        try {
            const lastSeen = new Date();
            await User.updateOne({ _id: userId }, { lastSeen });
            const contacts = await conversationService.contactIdsOf(userId);
            // They may have reconnected while we were waiting on the database.
            if (!presence.isOnline(userId)) {
                notifyPresence(contacts, { userId, online: false, lastSeen: lastSeen.toISOString() });
            }
        } catch (err) {
            console.error('Failed to record disconnect', err);
        }
    });
};

const onConnection = async (socket: ChatSocket) => {
    const { userId } = socket.data;
    socket.join(userRoom(userId));
    // Register handlers before any await so no early event is missed.
    registerHandlers(socket);

    const cameOnline = presence.add(userId, socket.id);
    try {
        const contacts = await conversationService.contactIdsOf(userId);
        socket.emit('presence:init', { online: contacts.filter(presence.isOnline) });
        // Skip if they already disconnected while we were loading contacts.
        if (cameOnline && presence.isOnline(userId)) notifyPresence(contacts, { userId, online: true });
    } catch (err) {
        console.error('Failed to load presence', err);
    }
};

export default class HandleSocket {
    static InitiateSocketIo(server: HttpServer) {
        const io: ChatServer = new Server(server, {
            cors: {
                origin: env.clientUrl,
                methods: ['GET', 'POST'],
            }
        });

        io.use(authenticate);
        io.on('connection', onConnection);
        setServer(io);

        return io;
    }
}
