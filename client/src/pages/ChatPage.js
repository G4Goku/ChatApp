import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useChat } from '../chat/ChatProvider';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import NewChatDialog from '../components/NewChatDialog';

export default function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { setActiveConversation, startDirect, startGroup } = useChat();
  const [newChatOpen, setNewChatOpen] = useState(false);

  useEffect(() => {
    setActiveConversation(conversationId);
    return () => setActiveConversation(null);
  }, [conversationId, setActiveConversation]);

  const openConversation = (conversation) => {
    setNewChatOpen(false);
    navigate(`/c/${conversation._id}`);
  };

  return (
    // On narrow screens only one pane shows: the list, or the open conversation.
    <div className={`app${conversationId ? ' app--chat-open' : ''}`}>
      <Sidebar onNewChat={() => setNewChatOpen(true)} />
      <ChatWindow conversationId={conversationId} />
      <NewChatDialog
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        onStartDirect={async (userId) => openConversation(await startDirect(userId))}
        onStartGroup={async (name, memberIds) => openConversation(await startGroup(name, memberIds))}
      />
    </div>
  );
}
