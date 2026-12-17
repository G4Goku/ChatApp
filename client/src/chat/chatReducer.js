import { idOf } from './format';

export const initialChatState = {
  conversations: [],
  conversationsLoaded: false,
  conversationsError: null,
  /** conversationId -> { items: Message[], hasMore, loading, error } */
  messages: {},
  /** conversationId -> { userId: userName } for people currently typing */
  typing: {},
  /** userId -> true for contacts who are online */
  online: {},
  /** conversationId -> number of messages received while it wasn't open */
  unread: {},
};

const byRecentActivity = (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt);

const upsertConversation = (conversations, conversation) => {
  const others = conversations.filter((c) => c._id !== conversation._id);
  return [...others, conversation].sort(byRecentActivity);
};

const mapParticipants = (conversations, userId, change) =>
  conversations.map((c) => ({
    ...c,
    participants: c.participants.map((p) => (idOf(p) === userId ? { ...p, ...change } : p)),
  }));

export function chatReducer(state, action) {
  switch (action.type) {
    case 'conversations/loaded':
      return {
        ...state,
        conversations: [...action.conversations].sort(byRecentActivity),
        conversationsLoaded: true,
        conversationsError: null,
      };

    case 'conversations/failed':
      return { ...state, conversationsLoaded: true, conversationsError: action.error };

    case 'conversations/upsert':
      return { ...state, conversations: upsertConversation(state.conversations, action.conversation) };

    case 'messages/loading':
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.conversationId]: { items: [], hasMore: false, ...state.messages[action.conversationId], loading: true, error: null },
        },
      };

    case 'messages/failed':
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.conversationId]: { items: [], hasMore: false, ...state.messages[action.conversationId], loading: false, error: action.error },
        },
      };

    case 'messages/loaded': {
      const current = state.messages[action.conversationId];
      const existing = action.older ? current?.items ?? [] : [];
      // Older pages go in front; skip anything already shown (a message can arrive live while a page loads).
      const known = new Set(existing.map((m) => m._id));
      const page = action.messages.filter((m) => !known.has(m._id));
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.conversationId]: {
            items: action.older ? [...page, ...existing] : page,
            hasMore: action.hasMore,
            loading: false,
            error: null,
          },
        },
      };
    }

    case 'message/received': {
      const { message, meId, activeId } = action;
      const conversationId = idOf(message.conversation);
      const thread = state.messages[conversationId];
      const alreadyShown = thread?.items.some((m) => m._id === message._id);

      const messages = thread && !alreadyShown
        ? { ...state.messages, [conversationId]: { ...thread, items: [...thread.items, message] } }
        : state.messages;

      const conversation = state.conversations.find((c) => c._id === conversationId);
      const conversations = conversation && !alreadyShown
        ? upsertConversation(state.conversations, {
          ...conversation,
          lastMessage: { _id: message._id, text: message.text, sender: idOf(message.sender), createdAt: message.createdAt },
          updatedAt: message.createdAt,
        })
        : state.conversations;

      const countsAsUnread = !alreadyShown && conversationId !== activeId && idOf(message.sender) !== meId;
      const unread = countsAsUnread
        ? { ...state.unread, [conversationId]: (state.unread[conversationId] ?? 0) + 1 }
        : state.unread;

      // A new message from someone means they've stopped typing.
      const typingHere = { ...state.typing[conversationId] };
      delete typingHere[idOf(message.sender)];

      return { ...state, messages, conversations, unread, typing: { ...state.typing, [conversationId]: typingHere } };
    }

    case 'unread/clear': {
      if (!state.unread[action.conversationId]) return state;
      const unread = { ...state.unread };
      delete unread[action.conversationId];
      return { ...state, unread };
    }

    case 'typing/set': {
      const { conversationId, userId, userName, isTyping } = action;
      const typingHere = { ...state.typing[conversationId] };
      if (isTyping) typingHere[userId] = userName;
      else delete typingHere[userId];
      return { ...state, typing: { ...state.typing, [conversationId]: typingHere } };
    }

    case 'presence/init':
      return { ...state, online: Object.fromEntries(action.online.map((id) => [id, true])) };

    case 'presence/add':
      return { ...state, online: { ...state.online, ...Object.fromEntries(action.online.map((id) => [id, true])) } };

    case 'presence/update': {
      const online = { ...state.online };
      if (action.online) online[action.userId] = true;
      else delete online[action.userId];
      const conversations = action.lastSeen
        ? mapParticipants(state.conversations, action.userId, { lastSeen: action.lastSeen })
        : state.conversations;
      return { ...state, online, conversations };
    }

    case 'connection/resync':
      // After a reconnect we may have missed messages: drop cached threads so they reload, and forget
      // typing state that can no longer be trusted.
      return { ...state, messages: {}, typing: {} };

    default:
      return state;
  }
}
