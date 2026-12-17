import { FilterQuery } from 'mongoose';
import Conversation from '../model/conversation.model';
import Message from '../model/message.model';
import { IMessage } from '../interfaces/interface';
import { PUBLIC_USER_FIELDS } from '../model/user.model';
import conversationService from './conversation.service';

interface ListOptions {
    /** Return messages older than this message id (cursor from the previous page). */
    before?: string;
    limit: number;
}

/** A page of messages in chronological order, plus whether older messages exist. */
const listMessages = async (conversationId: string, userId: string, { before, limit }: ListOptions) => {
    await conversationService.assertParticipant(conversationId, userId);

    const filter: FilterQuery<IMessage> = { conversation: conversationId };
    if (before) filter._id = { $lt: before };

    // Fetch one extra to know whether there's another page.
    const newestFirst = await Message.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate('sender', PUBLIC_USER_FIELDS);

    const hasMore = newestFirst.length > limit;
    return { messages: newestFirst.slice(0, limit).reverse(), hasMore };
};

/** Saves a message and returns it with the ids of everyone in the conversation (for real-time delivery). */
const sendMessage = async (conversationId: string, userId: string, text: string) => {
    const participantIds = await conversationService.assertParticipant(conversationId, userId);

    const message = await Message.create({ conversation: conversationId, sender: userId, text });
    // Also bumps updatedAt, which orders the conversation list.
    await Conversation.updateOne({ _id: conversationId }, { lastMessage: message._id });

    await message.populate('sender', PUBLIC_USER_FIELDS);
    return { message, participantIds };
};

export default {
    listMessages,
    sendMessage,
};
