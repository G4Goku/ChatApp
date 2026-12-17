import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import conversationService from '../service/conversation.service';
import messageService from '../service/message.service';
import { notifyNewConversation, notifyNewMessage } from '../socket/realtime';

// `auth` runs before every handler here, so req.user is always set.
const currentUserId = (req: Request) => req.user!.id as string;

/** Everyone in the conversation except the given user. */
const othersIn = (conversation: { participants: unknown[] }, userId: string) =>
    conversation.participants
        .map((p) => String((p as { _id?: unknown })._id ?? p))
        .filter((id) => id !== userId);

const list = asyncHandler(async (req: Request, res: Response) => {
    const conversations = await conversationService.listForUser(currentUserId(req));
    res.status(200).json({ conversations });
});

const get = asyncHandler(async (req: Request, res: Response) => {
    const conversation = await conversationService.getForUser(req.params.id, currentUserId(req));
    res.status(200).json({ conversation });
});

const createDirect = asyncHandler(async (req: Request, res: Response) => {
    const userId = currentUserId(req);
    const { conversation, created } = await conversationService.findOrCreateDirect(userId, req.body.userId);
    if (created) notifyNewConversation(othersIn(conversation, userId), conversation);
    res.status(200).json({ conversation });
});

const createGroup = asyncHandler(async (req: Request, res: Response) => {
    const userId = currentUserId(req);
    const { name, memberIds } = req.body;
    const conversation = await conversationService.createGroup(userId, name, memberIds);
    notifyNewConversation(othersIn(conversation, userId), conversation);
    res.status(201).json({ conversation });
});

const listMessages = asyncHandler(async (req: Request, res: Response) => {
    // Already validated and converted (limit is a number) by conversationValidation.listMessages.
    const { before, limit } = req.query as unknown as { before?: string; limit: number };
    const page = await messageService.listMessages(req.params.id, currentUserId(req), { before, limit });
    res.status(200).json(page);
});

const sendMessage = asyncHandler(async (req: Request, res: Response) => {
    const { message, participantIds } = await messageService.sendMessage(req.params.id, currentUserId(req), req.body.text);
    notifyNewMessage(participantIds, message);
    res.status(201).json({ message });
});

export default {
    list,
    get,
    createDirect,
    createGroup,
    listMessages,
    sendMessage,
};
