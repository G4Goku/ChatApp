import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { buildRows, formatTime } from '../chat/format';

/** Distance from the bottom (px) within which we keep following new messages. */
const STICK_THRESHOLD = 120;

/** Render with `key={conversation._id}` so scroll state starts fresh for each conversation. */
export default function MessageList({ conversation, thread, meId, onLoadOlder }) {
  const scrollRef = useRef(null);
  const previous = useRef({ firstId: null, lastId: null, scrollHeight: 0, atBottom: true });
  const items = useMemo(() => thread?.items ?? [], [thread]);
  const rows = useMemo(() => buildRows(items, meId), [items, meId]);

  // Keep the view steady: follow new messages when already at the bottom, and keep the
  // reading position when older messages are added above.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const firstId = items[0]?._id ?? null;
    const lastId = items[items.length - 1]?._id ?? null;
    const prev = previous.current;
    const lastMine = items[items.length - 1] && rows[rows.length - 1]?.mine;

    if (prev.firstId && firstId !== prev.firstId && lastId === prev.lastId) {
      el.scrollTop += el.scrollHeight - prev.scrollHeight; // older page prepended
    } else if (lastId !== prev.lastId && (prev.atBottom || lastMine || !prev.lastId)) {
      el.scrollTop = el.scrollHeight;
    }
    previous.current = { firstId, lastId, scrollHeight: el.scrollHeight, atBottom: prev.atBottom };
  }, [items, rows]);

  const onScroll = () => {
    const el = scrollRef.current;
    previous.current.atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
    previous.current.scrollHeight = el.scrollHeight;
  };

  let content;
  if (!thread || (thread.loading && items.length === 0)) {
    content = <p className="thread__note">Loading messages…</p>;
  } else if (thread.error && items.length === 0) {
    content = (
      <div className="thread__note">
        <p>{thread.error}</p>
        <button type="button" className="btn btn--ghost" onClick={() => onLoadOlder(false)}>Try again</button>
      </div>
    );
  } else if (items.length === 0) {
    content = <p className="thread__note">No messages yet. Say hello.</p>;
  } else {
    content = (
      <>
        {thread.hasMore && (
          <div className="thread__more">
            <button type="button" className="btn btn--ghost" onClick={() => onLoadOlder(true)} disabled={thread.loading}>
              {thread.loading ? 'Loading…' : 'Load earlier messages'}
            </button>
          </div>
        )}
        <ol className="thread__messages">
          {rows.map((row) => {
            if (row.type === 'day') {
              return <li key={row.key} className="day-divider"><span>{row.label}</span></li>;
            }
            const { message, mine, firstInGroup, lastInGroup } = row;
            const classes = ['msg', mine ? 'msg--mine' : 'msg--theirs'];
            if (firstInGroup) classes.push('msg--first');
            if (lastInGroup) classes.push('msg--last');
            return (
              <li key={row.key} className={classes.join(' ')}>
                {conversation.isGroup && !mine && firstInGroup && (
                  <span className="msg__sender">{message.sender?.userName}</span>
                )}
                <span className="msg__bubble">
                  <span className="visually-hidden">{mine ? 'You' : message.sender?.userName}: </span>
                  <span className="msg__text">{message.text}</span>
                  <time className="msg__time" dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
                </span>
              </li>
            );
          })}
        </ol>
      </>
    );
  }

  return (
    <div className="thread" ref={scrollRef} onScroll={onScroll} aria-live="polite" aria-relevant="additions">
      {content}
    </div>
  );
}
