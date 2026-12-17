import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SERVER_URL, errorMessage } from '../api/client';
import * as endpoints from '../api/endpoints';
import { useAuth } from '../auth/AuthProvider';
import { chatReducer, initialChatState } from './chatReducer';
import { idOf } from './format';

const ChatContext = createContext(null);

/** If a "typing" signal isn't refreshed within this time, stop showing it (covers lost "stop" events). */
const TYPING_EXPIRY_MS = 6000;
const SEND_TIMEOUT_MS = 8000;

export function ChatProvider({ children }) {
  const { token, user, signOut } = useAuth();
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const activeIdRef = useRef(null);
  const meIdRef = useRef(user?._id);
  meIdRef.current = user?._id;
  const typingTimers = useRef({});
  const stateRef = useRef(state);
  stateRef.current = state;

  const loadConversations = useCallback(async () => {
    try {
      const { conversations } = await endpoints.listConversations();
      dispatch({ type: 'conversations/loaded', conversations });
    } catch (error) {
      dispatch({ type: 'conversations/failed', error: errorMessage(error) });
    }
  }, []);

  const loadMessages = useCallback(async (conversationId, { older = false } = {}) => {
    const thread = stateRef.current.messages[conversationId];
    if (thread?.loading) return;
    const before = older ? thread?.items[0]?._id : undefined;
    dispatch({ type: 'messages/loading', conversationId });
    try {
      const page = await endpoints.listMessages(conversationId, before);
      dispatch({ type: 'messages/loaded', conversationId, older, ...page });
    } catch (error) {
      dispatch({ type: 'messages/failed', conversationId, error: errorMessage(error) });
    }
  }, []);

  /** Ask which of these users are online (used when someone new becomes a contact). */
  const refreshPresence = useCallback((userIds) => {
    const socket = socketRef.current;
    if (!socket?.connected || userIds.length === 0) return;
    socket.timeout(SEND_TIMEOUT_MS).emit('presence:query', { userIds }, (err, res) => {
      if (!err && res?.ok) dispatch({ type: 'presence/add', online: res.online });
    });
  }, []);

  const addConversation = useCallback((conversation) => {
    dispatch({ type: 'conversations/upsert', conversation });
    refreshPresence(conversation.participants.map(idOf).filter((id) => id !== meIdRef.current));
  }, [refreshPresence]);

  const receiveMessage = useCallback((message) => {
    const known = stateRef.current.conversations.some((c) => c._id === idOf(message.conversation));
    dispatch({ type: 'message/received', message, meId: meIdRef.current, activeId: activeIdRef.current });
    if (!known) loadConversations();
  }, [loadConversations]);

  const setTyping = useCallback((payload) => {
    const key = `${payload.conversationId}:${payload.userId}`;
    clearTimeout(typingTimers.current[key]);
    dispatch({ type: 'typing/set', ...payload });
    if (payload.isTyping) {
      typingTimers.current[key] = setTimeout(
        () => dispatch({ type: 'typing/set', ...payload, isTyping: false }),
        TYPING_EXPIRY_MS,
      );
    }
  }, []);

  // One socket per signed-in session.
  useEffect(() => {
    if (!token) return undefined;
    loadConversations();

    const socket = io(SERVER_URL, { auth: { token } });
    socketRef.current = socket;
    let connectedBefore = false;

    socket.on('connect', () => {
      setConnected(true);
      if (connectedBefore) {
        // Catch up on anything sent while we were disconnected. Clearing the cached threads makes
        // the open conversation reload its messages.
        dispatch({ type: 'connection/resync' });
        loadConversations();
      }
      connectedBefore = true;
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => {
      setConnected(false);
      // The server rejected our token: it expired or the account is gone. Anything else is retried.
      if (err.message === 'Invalid or expired token' || err.message === 'Authentication required') signOut();
    });

    socket.on('message:new', ({ message }) => receiveMessage(message));
    socket.on('conversation:new', ({ conversation }) => addConversation(conversation));
    socket.on('typing', setTyping);
    socket.on('presence:init', ({ online }) => dispatch({ type: 'presence/init', online }));
    socket.on('presence', (payload) => dispatch({ type: 'presence/update', ...payload }));

    const timers = typingTimers.current;
    return () => {
      socket.disconnect();
      socketRef.current = null;
      Object.values(timers).forEach(clearTimeout);
    };
  }, [token, signOut, loadConversations, receiveMessage, addConversation, setTyping]);

  const setActiveConversation = useCallback((conversationId) => {
    activeIdRef.current = conversationId ?? null;
    if (conversationId) dispatch({ type: 'unread/clear', conversationId });
  }, []);

  /** Resolves with the saved message, or rejects with a message to show the user. */
  const sendMessage = useCallback((conversationId, text) => new Promise((resolve, reject) => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      // Socket is down: REST still works, and we add the message ourselves since no event will arrive.
      endpoints.sendMessage(conversationId, text)
        .then(({ message }) => {
          receiveMessage(message);
          resolve(message);
        })
        .catch((error) => reject(new Error(errorMessage(error))));
      return;
    }
    socket.timeout(SEND_TIMEOUT_MS).emit('message:send', { conversationId, text }, (err, res) => {
      if (err) return reject(new Error('The server didn\'t confirm the message. Check your connection and send it again.'));
      if (!res.ok) return reject(new Error(res.error));
      receiveMessage(res.message); // usually already added by message:new; the reducer ignores duplicates
      return resolve(res.message);
    });
  }), [receiveMessage]);

  const sendTyping = useCallback((conversationId, isTyping) => {
    socketRef.current?.emit(isTyping ? 'typing:start' : 'typing:stop', { conversationId });
  }, []);

  const startDirect = useCallback(async (userId) => {
    const { conversation } = await endpoints.openDirect(userId);
    addConversation(conversation);
    return conversation;
  }, [addConversation]);

  const startGroup = useCallback(async (name, memberIds) => {
    const { conversation } = await endpoints.createGroup(name, memberIds);
    addConversation(conversation);
    return conversation;
  }, [addConversation]);

  const value = useMemo(() => ({
    ...state,
    me: user,
    connected,
    loadConversations,
    loadMessages,
    setActiveConversation,
    sendMessage,
    sendTyping,
    startDirect,
    startGroup,
  }), [state, user, connected, loadConversations, loadMessages, setActiveConversation, sendMessage, sendTyping, startDirect, startGroup]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export const useChat = () => useContext(ChatContext);
