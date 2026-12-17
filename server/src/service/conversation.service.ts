import Conversation from '../model/conversation.model';
import User, { PUBLIC_USER_FIELDS } from '../model/user.model';
import HttpError from '../utils/httpError';
import constants from '../utils/constants';
import { isDuplicateKeyError } from '../utils/mongoErrors';

const directKeyFor = (userA: string, userB: string) => [userA, userB].sort().join('_');

/** Conversations the user is in, most recently active first. */
const listForUser = (userId: string) =>
    Conversation.find({ participants: userId })
        .sort({ updatedAt: -1 })
        .populate('participants', PUBLIC_USER_FIELDS)
        .populate('lastMessage', 'text sender createdAt');

/** The conversation, if the user is a participant; otherwise 404 (so ids of other people's chats aren't confirmed). */
const getForUser = async (conversationId: string, userId: string) => {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: userId })
        .populate('participants', PUBLIC_USER_FIELDS)
        .populate('lastMessage', 'text sender createdAt');
    if (!conversation) throw new HttpError(404, constants.CONVERSATION_NOT_FOUND);
    return conversation;
};

/** Throws 404 unless the user is a participant. Returns the participant ids. */
const assertParticipant = async (conversationId: string, userId: string) => {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: userId })
        .select('participants')
        .lean();
    if (!conversation) throw new HttpError(404, constants.CONVERSATION_NOT_FOUND);
    return conversation.participants.map(String);
};

/** Ids of everyone the user shares at least one conversation with (excluding the user). */
const contactIdsOf = async (userId: string) => {
    const ids: unknown[] = await Conversation.distinct('participants', { participants: userId });
    return ids.map(String).filter((id) => id !== userId);
};

/**
 * Returns the existing one-to-one conversation between the two users, creating it if needed.
 * `created` is true only for the request that actually created it.
 */
const findOrCreateDirect = async (userId: string, otherUserId: string) => {
    if (userId === otherUserId) throw new HttpError(400, constants.CANNOT_CHAT_WITH_SELF);
    if (!(await User.exists({ _id: otherUserId }))) throw new HttpError(404, constants.USER_NOT_FOUND);

    const directKey = directKeyFor(userId, otherUserId);
    let created = false;
    let conversation = await Conversation.findOne({ directKey });
    if (!conversation) {
        try {
            conversation = await Conversation.create({ directKey, isGroup: false, participants: [userId, otherUserId] });
            created = true;
        } catch (error) {
            // Both users started the chat at the same moment; the other request created it, so just return it.
            if (!isDuplicateKeyError(error)) throw error;
            conversation = await Conversation.findOne({ directKey });
        }
    }
    return { conversation: await getForUser(conversation!.id, userId), created };
};

const createGroup = async (userId: string, name: string, memberIds: string[]) => {
    const participantIds = [...new Set([userId, ...memberIds])];
    const found = await User.countDocuments({ _id: { $in: participantIds } });
    if (found !== participantIds.length) throw new HttpError(404, constants.USER_NOT_FOUND);

    const conversation = await Conversation.create({
        isGroup: true,
        name,
        admin: userId,
        participants: participantIds,
    });
    return getForUser(conversation.id, userId);
};

export default {
    listForUser,
    getForUser,
    assertParticipant,
    contactIdsOf,
    findOrCreateDirect,
    createGroup,
};
