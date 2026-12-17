import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { ChatProvider } from './chat/ChatProvider';
import AuthPage from './pages/AuthPage';
import ChatPage from './pages/ChatPage';

function SignedIn({ children }) {
  const { user, checking } = useAuth();
  if (checking) return <p className="splash">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

function SignedOut({ children }) {
  const { user, checking } = useAuth();
  if (checking) return <p className="splash">Loading…</p>;
  return user ? <Navigate to="/" replace /> : children;
}

function ChatRoutes() {
  return (
    <SignedIn>
      <ChatProvider>
        <Routes>
          <Route path="/" element={<ChatPage />} />
          <Route path="/c/:conversationId" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ChatProvider>
    </SignedIn>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<SignedOut><AuthPage mode="login" /></SignedOut>} />
          <Route path="/register" element={<SignedOut><AuthPage mode="register" /></SignedOut>} />
          <Route path="/*" element={<ChatRoutes />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
