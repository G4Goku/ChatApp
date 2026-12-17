import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RiArrowLeftLine } from 'react-icons/ri';
import { useChat } from '../chat/ChatProvider';
import {
  conversationTitle, idOf, lastSeenText, otherParticipant, typingText,
} from '../chat/format';
import Avatar from './Avatar';
import MessageList from './MessageList';
import Composer from './Composer';

function Subtitle({ conversation }) {
  const { me, online, typing } = useChat();
  const typingNames = Object.values(typing[conversation._id] ?? {});
  if (typingNames.length) {
    return (
      <p className="chat__subtitle chat__subtitle--typing">
        <span className="typing-dots" aria-hidden="true"><span /><span /><span /></span>
        {conversation.isGroup ? typingText(typingNames) : 'typing…'}
      </p>
    );
  }
  if (conversation.isGroup) {
    const onlineCount = conversation.participants.filter((p) => idOf(p) !== me._id && online[idOf(p)]).length;
    const members = `${conversation.participants.length} members`;
    return <p className="chat__subtitle">{onlineCount ? `${members}, ${onlineCount} online` : members}</p>;
  }
  const other = otherParticipant(conversation, me._id);
  if (online[idOf(other)]) return <p className="chat__subtitle chat__subtitle--online">Online</p>;
  return <p className="chat__subtitle">{lastSeenText(other?.lastSeen)}</p>;
}

export default function ChatWindow({ conversationId }) {
  const { conversations, conversationsLoaded, messages, me, online, loadMessages, sendMessage, sendTyping } = useChat();
  const conversation = conversations.find((c) => c._id === conversationId);
  const thread = messages[conversationId];

  useEffect(() => {
    if (conversation && !thread) loadMessages(conversationId);
  }, [conversation, thread, conversationId, loadMessages]);

  if (!conversationId) {
    return (
      <section className="chat chat--empty">
        <p>Choose a conversation, or start a new one with the pencil button.</p>
      </section>
    );
  }

  if (!conversation) {
    return (
      <section className="chat chat--empty">
        <p>{conversationsLoaded ? "This conversation doesn't exist, or you're not in it." : 'Loading…'}</p>
        <Link to="/" className="btn btn--ghost">Back to conversations</Link>
      </section>
    );
  }

  const title = conversationTitle(conversation, me._id);
  const other = conversation.isGroup ? null : otherParticipant(conversation, me._id);

  return (
    <section className="chat" aria-label={`Conversation with ${title}`}>
      <header className="chat__header">
        <Link to="/" className="icon-btn chat__back" title="Back to conversations">
          <RiArrowLeftLine aria-hidden="true" />
          <span className="visually-hidden">Back to conversations</span>
        </Link>
        <Avatar name={title} group={conversation.isGroup} online={Boolean(other && online[idOf(other)])} />
        <div className="chat__heading">
          <h2 className="chat__title">{title}</h2>
          <Subtitle conversation={conversation} />
        </div>
      </header>

      <MessageList
        key={conversationId}
        conversation={conversation}
        thread={thread}
        meId={me._id}
        onLoadOlder={(older) => loadMessages(conversationId, { older })}
      />

      <Composer
        conversationId={conversationId}
        onSend={(text) => sendMessage(conversationId, text)}
        onTyping={(isTyping) => sendTyping(conversationId, isTyping)}
      />
    </section>
  );
}
