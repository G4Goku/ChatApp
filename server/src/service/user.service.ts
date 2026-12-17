import User, { PUBLIC_USER_FIELDS } from '../model/user.model';
import { USER_SEARCH_LIMIT } from '../utils/limits';

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Find people to start a chat with: partial match on user name, or exact match on email.
 * Emails are matched exactly so the search can't be used to list everyone's address.
 */
const searchUsers = (query: string, excludeUserId: string) =>
    User.find({
        _id: { $ne: excludeUserId },
        $or: [
            { userName: { $regex: escapeRegex(query), $options: 'i' } },
            { email: query.toLowerCase() },
        ],
    })
        .select(PUBLIC_USER_FIELDS)
        .sort({ userName: 1 })
        .limit(USER_SEARCH_LIMIT);

export default {
    searchUsers,
};
