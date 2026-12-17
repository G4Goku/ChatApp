const MINUTE = 60 * 1000;
/** Consecutive messages from one person closer together than this are drawn as one group. */
const GROUP_GAP = 5 * MINUTE;

export const idOf = (value) => (value && typeof value === 'object' ? value._id : value);

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / (24 * 60 * MINUTE));

// 'numeric' hours avoid a leading zero, which Atkinson Hyperlegible draws slashed ("Ø9:15").
export const formatTime = (value) =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** Short timestamp for the conversation list: time today, then "Yesterday", weekday, or date. */
export const formatListTime = (value, now = new Date()) => {
  const date = new Date(value);
  const days = daysBetween(date, now);
  if (days <= 0) return formatTime(date);
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString([], { weekday: 'short' });
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

/** Separator between days in a conversation. */
export const dayLabel = (value, now = new Date()) => {
  const date = new Date(value);
  const days = daysBetween(date, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString([], {
    weekday: 'long', day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }),
  });
};

export const lastSeenText = (value, now = new Date()) => {
  if (!value) return 'Offline';
  const date = new Date(value);
  const minutes = Math.floor((now - date) / MINUTE);
  if (minutes < 1) return 'Last seen just now';
  if (minutes < 60) return `Last seen ${minutes} min ago`;
  const days = daysBetween(date, now);
  if (days === 0) return `Last seen today at ${formatTime(date)}`;
  if (days === 1) return `Last seen yesterday at ${formatTime(date)}`;
  return `Last seen ${date.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
};

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';

/** The other person in a direct chat. */
export const otherParticipant = (conversation, meId) =>
  conversation.participants.find((p) => idOf(p) !== meId) ?? conversation.participants[0];

export const conversationTitle = (conversation, meId) =>
  (conversation.isGroup ? conversation.name : otherParticipant(conversation, meId)?.userName) || 'Conversation';

export const participantName = (conversation, userId) =>
  conversation.participants.find((p) => idOf(p) === userId)?.userName ?? 'Someone';

/** "Bob is typing…", "Bob and Carol are typing…", "3 people are typing…" */
export const typingText = (names) => {
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return `${names.length} people are typing…`;
};

/**
 * Turns a chronological message list into render rows: a day separator whenever the date changes,
 * and messages marked with whether they start or end a run from the same sender.
 */
export const buildRows = (messages, meId, now = new Date()) => {
  const rows = [];
  messages.forEach((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const created = new Date(message.createdAt);
    const sender = idOf(message.sender);

    const newDay = !previous || daysBetween(new Date(previous.createdAt), created) !== 0;
    if (newDay) rows.push({ type: 'day', key: `day-${message._id}`, label: dayLabel(created, now) });

    const continuesFrom = (other) =>
      other
      && idOf(other.sender) === sender
      && Math.abs(new Date(other.createdAt) - created) < GROUP_GAP
      && daysBetween(new Date(other.createdAt), created) === 0;

    rows.push({
      type: 'message',
      key: message._id,
      message,
      mine: sender === meId,
      firstInGroup: newDay || !continuesFrom(previous),
      lastInGroup: !continuesFrom(next),
    });
  });
  return rows;
};
