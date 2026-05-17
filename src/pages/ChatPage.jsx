import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useParams, useNavigate } from 'react-router-dom';
import ChatList from '@/components/ChatList';
import ChatWindow from '@/components/ChatWindow';

const ChatPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();

  // Prevent body scrolling to avoid interference with chat scrolling
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>Chats · SportMedConnect</title>
      </Helmet>
      
      {/* 
        Fixed layout structure:
        - Mobile: fixed positioning between header (~60px) and bottom nav (~65px)
        - Desktop: static positioning filling remaining height under header
        This guarantees the composer is never hidden and messages scroll independently.
      */}
      <div className="fixed top-[64px] bottom-[65px] left-0 right-0 md:static md:h-[calc(100vh-64px)] flex w-full overflow-hidden bg-white z-20">
        
        {/* Left Pane: Chat List (hidden on mobile if conversation is selected) */}
        <div className={`w-full md:w-[350px] lg:w-[400px] flex-shrink-0 border-r border-slate-200 h-full overflow-hidden flex flex-col ${conversationId ? 'hidden md:flex' : 'flex'}`}>
          <ChatList selectedId={conversationId} />
        </div>

        {/* Right Pane: Chat Window / Empty State (hidden on mobile if NO conversation is selected) */}
        <div className={`flex-1 h-full overflow-hidden min-w-0 flex flex-col bg-slate-50 ${!conversationId ? 'hidden md:flex' : 'flex'}`}>
          {conversationId ? (
            <ChatWindow 
              conversationId={conversationId} 
              onBack={() => navigate('/dashboard/chats')} 
            />
          ) : (
            <div className="hidden md:flex flex-col items-center justify-center h-full text-slate-500 w-full relative z-10">
              <div className="w-16 h-16 bg-slate-200/50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="font-semibold text-slate-500">Select a chat to start messaging</p>
            </div>
          )}
        </div>

      </div>
    </>
  );
};

export default ChatPage;