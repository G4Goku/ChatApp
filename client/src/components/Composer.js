import React, { useEffect, useRef, useState } from 'react';
import { RiSendPlane2Fill } from 'react-icons/ri';

const MAX_LENGTH = 2000;
/** Resend "typing" at most this often while the person keeps typing. */
const TYPING_REFRESH_MS = 3000;
/** Send "stopped typing" after this long without a keystroke. */
const TYPING_IDLE_MS = 2500;

export default function Composer({ conversationId, onSend, onTyping }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const typing = useRef({ active: false, lastSent: 0, idleTimer: null });

  const stopTyping = () => {
    const t = typing.current;
    clearTimeout(t.idleTimer);
    if (t.active) onTyping(false);
    t.active = false;
    t.lastSent = 0;
  };

  // New conversation: clear the draft state and stop any typing signal for the old one.
  useEffect(() => {
    setText('');
    setError(null);
    // On phones, focusing would pop the keyboard open every time a conversation is opened.
    if (window.matchMedia('(min-width: 761px)').matches) inputRef.current?.focus();
    return stopTyping;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  // Grow the box with its content, up to the CSS max-height.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  const onChange = (event) => {
    setText(event.target.value);
    setError(null);
    const t = typing.current;
    const now = Date.now();
    if (event.target.value.trim() && now - t.lastSent > TYPING_REFRESH_MS) {
      onTyping(true);
      t.active = true;
      t.lastSent = now;
    }
    clearTimeout(t.idleTimer);
    t.idleTimer = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  const send = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setText('');
    clearTimeout(typing.current.idleTimer);
    typing.current.active = false; // the server clears typing when the message arrives
    typing.current.lastSent = 0;
    try {
      await onSend(trimmed);
    } catch (err) {
      setText(trimmed); // give the text back so nothing is lost
      setError(`Not sent: ${err.message}`);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  };

  const remaining = MAX_LENGTH - text.length;

  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
      {error && <p className="composer__error" role="alert">{error}</p>}
      <div className="composer__row">
        <label htmlFor="composer-input" className="visually-hidden">Message</label>
        <textarea
          id="composer-input"
          ref={inputRef}
          className="composer__input"
          rows={1}
          value={text}
          maxLength={MAX_LENGTH}
          placeholder="Write a message"
          onChange={onChange}
          onKeyDown={onKeyDown}
          onBlur={stopTyping}
        />
        <button type="submit" className="composer__send" disabled={!text.trim() || sending} title="Send">
          <RiSendPlane2Fill aria-hidden="true" />
          <span className="visually-hidden">Send</span>
        </button>
      </div>
      {remaining < 200 && <p className="composer__count">{remaining} characters left</p>}
    </form>
  );
}
