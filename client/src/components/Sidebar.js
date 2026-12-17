import React from 'react';
import { NavLink } from 'react-router-dom';
import { RiEditBoxLine, RiLogoutBoxRLine } from 'react-icons/ri';
import { useChat } from '../chat/ChatProvider';
import { useAuth } from '../auth/AuthProvider';
import {
  conversationTitle, formatListTime, idOf, otherParticipant, participantName, typingText,
} from '../chat/format';
import Avatar from './Avatar';

function preview(conversation, meId, typingNames) {
  if (typingNames.length) return { text: typingText(typingNames), typing: true };
  const last = conversation.lastMessage;
  if (!last) return { text: conversation.isGroup ? 'Group created' : 'No messages yet', empty: true };
  const senderId = idOf(last.sender);
  const prefix = senderId === meId ? 'You: ' : conversation.isGroup ? `${participantName(conversation, senderId)}: ` : '';
  return { text: prefix + last.text };
}

function ConversationItem({ conversation }) {
  const { me, online, typing, unread } = useChat();
  const title = conversationTitle(conversation, me._id);
  const other = conversation.isGroup ? null : otherParticipant(conversation, me._id);
  const isOnline = Boolean(other && online[idOf(other)]);
  const typingNames = Object.values(typing[conversation._id] ?? {});
  const line = preview(conversation, me._id, typingNames);
  const unreadCount = unread[conversation._id] ?? 0;
  const time = conversation.lastMessage?.createdAt ?? conversation.updatedAt;

  return (
    <li>
      <NavLink to={`/c/${conversation._id}`} className={({ isActive }) => `conv${isActive ? ' conv--active' : ''}${unreadCount ? ' conv--unread' : ''}`}>
        <Avatar name={title} group={conversation.isGroup} online={isOnline} />
        <span className="conv__body">
          <span className="conv__top">
            <span className="conv__title">{title}</span>
            <time className="conv__time" dateTime={time}>{formatListTime(time)}</time>
          </span>
          <span className="conv__bottom">
            <span className={`conv__preview${line.typing ? ' conv__preview--typing' : ''}${line.empty ? ' conv__preview--empty' : ''}`}>
              {line.text}
            </span>
            {unreadCount > 0 && (
              <span className="conv__unread">
                {unreadCount}
                <span className="visually-hidden"> unread</span>
              </span>
            )}
          </span>
        </span>
      </NavLink>
    </li>
  );
}

export default function Sidebar({ onNewChat }) {
  const { conversations, conversationsLoaded, conversationsError, loadConversations, connected, me } = useChat();
  const { signOut } = useAuth();

  let body;
  if (!conversationsLoaded) {
    body = <p className="sidebar__note">Loading conversations…</p>;
  } else if (conversationsError) {
    body = (
      <div className="sidebar__note">
        <p>{conversationsError}</p>
        <button type="button" className="btn btn--ghost-light" onClick={loadConversations}>Try again</button>
      </div>
    );
  } else if (conversations.length === 0) {
    body = (
      <div className="sidebar__note">
        <p>No conversations yet. Find someone by name or email to start one.</p>
        <button type="button" className="btn btn--accent" onClick={onNewChat}>New chat</button>
      </div>
    );
  } else {
    body = (
      <ul className="conv-list">
        {conversations.map((c) => <ConversationItem key={c._id} conversation={c} />)}
      </ul>
    );
  }

  return (
    <aside className="sidebar" aria-label="Conversations">
      <header className="sidebar__header">
        <h1 className="wordmark">ChatApp</h1>
        <button type="button" className="icon-btn icon-btn--light" onClick={onNewChat} title="New chat">
          <RiEditBoxLine aria-hidden="true" />
          <span className="visually-hidden">New chat</span>
        </button>
      </header>

      {!connected && conversationsLoaded && (
        <p className="sidebar__status" role="status">Reconnecting… new messages will appear when you're back online.</p>
      )}

      <nav className="sidebar__list">{body}</nav>

      <footer className="sidebar__footer">
        <span className="sidebar__me">
          <Avatar name={me.userName} size="sm" />
          <span className="sidebar__me-name">{me.userName}</span>
        </span>
        <button type="button" className="icon-btn icon-btn--light" onClick={signOut} title="Sign out">
          <RiLogoutBoxRLine aria-hidden="true" />
          <span className="visually-hidden">Sign out</span>
        </button>
      </footer>
    </aside>
  );
}
