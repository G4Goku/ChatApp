import React, { useEffect, useRef, useState } from 'react';
import { RiCheckLine, RiCloseLine } from 'react-icons/ri';
import { searchUsers } from '../api/endpoints';
import { errorMessage } from '../api/client';
import Avatar from './Avatar';

const SEARCH_DELAY_MS = 250;

function useUserSearch(query) {
  const [state, setState] = useState({ results: [], searching: false, error: null });

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setState({ results: [], searching: false, error: null });
      return undefined;
    }
    setState((s) => ({ ...s, searching: true, error: null }));
    let cancelled = false;
    const timer = setTimeout(() => {
      searchUsers(q)
        .then(({ users }) => !cancelled && setState({ results: users, searching: false, error: null }))
        .catch((err) => !cancelled && setState({ results: [], searching: false, error: errorMessage(err) }));
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return state;
}

/**
 * Start a direct message (pick one person) or a group (pick two or more and name it).
 * Uses the native <dialog> element, which handles focus trapping and Escape.
 */
export default function NewChatDialog({ open, onClose, onStartDirect, onStartGroup }) {
  const dialogRef = useRef(null);
  const [mode, setMode] = useState('direct');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { results, searching, error: searchError } = useUserSearch(query);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setMode('direct');
      setQuery('');
      setSelected([]);
      setGroupName('');
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (user) =>
    setSelected((current) => (current.some((u) => u._id === user._id)
      ? current.filter((u) => u._id !== user._id)
      : [...current, user]));

  const canCreateGroup = groupName.trim() && selected.length >= 2 && !busy;

  let resultsBody;
  if (!query.trim()) {
    resultsBody = <p className="picker__note">Type part of someone's name, or their full email address.</p>;
  } else if (searchError) {
    resultsBody = <p className="picker__note picker__note--error">{searchError}</p>;
  } else if (searching && results.length === 0) {
    resultsBody = <p className="picker__note">Searching…</p>;
  } else if (results.length === 0) {
    resultsBody = <p className="picker__note">No one matches “{query.trim()}”. Emails must be typed in full.</p>;
  } else {
    resultsBody = (
      <ul className="picker__results">
        {results.map((user) => {
          const isSelected = selected.some((u) => u._id === user._id);
          return (
            <li key={user._id}>
              {mode === 'direct' ? (
                <button type="button" className="picker__item" disabled={busy} onClick={() => run(() => onStartDirect(user._id))}>
                  <Avatar name={user.userName} size="sm" />
                  <span>{user.userName}</span>
                </button>
              ) : (
                <button type="button" className={`picker__item${isSelected ? ' picker__item--selected' : ''}`} aria-pressed={isSelected} onClick={() => toggle(user)}>
                  <Avatar name={user.userName} size="sm" />
                  <span>{user.userName}</span>
                  {isSelected && <RiCheckLine className="picker__check" aria-hidden="true" />}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <dialog ref={dialogRef} className="dialog" onClose={onClose} aria-labelledby="new-chat-title">
      <header className="dialog__header">
        <h2 id="new-chat-title" className="dialog__title">New chat</h2>
        <button type="button" className="icon-btn" onClick={onClose} title="Close">
          <RiCloseLine aria-hidden="true" />
          <span className="visually-hidden">Close</span>
        </button>
      </header>

      <div className="segmented" role="group" aria-label="Chat type">
        <button type="button" aria-pressed={mode === 'direct'} onClick={() => setMode('direct')}>One person</button>
        <button type="button" aria-pressed={mode === 'group'} onClick={() => setMode('group')}>Group</button>
      </div>

      {mode === 'group' && (
        <div className="field">
          <label htmlFor="group-name">Group name</label>
          <input id="group-name" value={groupName} maxLength={50} onChange={(e) => setGroupName(e.target.value)} />
        </div>
      )}

      <div className="field">
        <label htmlFor="people-search">{mode === 'group' ? 'Add people' : 'Find someone'}</label>
        <input
          id="people-search"
          type="search"
          autoComplete="off"
          placeholder="Name or email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {mode === 'group' && selected.length > 0 && (
        <ul className="chips" aria-label="Selected people">
          {selected.map((user) => (
            <li key={user._id} className="chip">
              {user.userName}
              <button type="button" onClick={() => toggle(user)} title={`Remove ${user.userName}`}>
                <RiCloseLine aria-hidden="true" />
                <span className="visually-hidden">Remove {user.userName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="picker">{resultsBody}</div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {mode === 'group' && (
        <footer className="dialog__footer">
          <p className="dialog__hint">{selected.length < 2 ? `Pick at least ${2 - selected.length} more ${selected.length === 1 ? 'person' : 'people'}.` : `${selected.length} people selected.`}</p>
          <button type="button" className="btn btn--primary" disabled={!canCreateGroup} onClick={() => run(() => onStartGroup(groupName.trim(), selected.map((u) => u._id)))}>
            {busy ? 'Creating…' : 'Create group'}
          </button>
        </footer>
      )}
    </dialog>
  );
}
