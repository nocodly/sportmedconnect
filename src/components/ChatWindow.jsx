import React, { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, AlertCircle, MessageSquare, MoreVertical } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { sendChatNotificationEmail } from '@/utils/emailService';
import { useNavigate } from 'react-router-dom';

const ChatWindow = ({ conversationId, onBack }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const messagesEndRef = useRef(null);
  const pollingIntervalRef = useRef(null);
  const channelRef = useRef(null);

  useEffect(() => {
    if (!conversationId || !currentUser) return;

    const fetchConversationDetails = async () => {
      const { data: convData, error } = await supabase.from('conversations').select('*').eq('id', conversationId);
      
      if (error) {
        console.error('[ChatWindow] Error fetching conversation:', error);
        return;
      }
      
      const conv = convData?.[0];
      if (!conv) {
        return;
      }

      let otherUserId = null;
      if (conv.user1_id && conv.user2_id) {
        otherUserId = conv.user1_id === currentUser.id ? conv.user2_id : conv.user1_id;
      } else {
        otherUserId = conv.doctor_id === currentUser.id ? conv.organizer_id : conv.doctor_id;
      }

      let otherUser = null;
      if (otherUserId) {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('id, full_name, email, avatar_url, role')
          .eq('id', otherUserId);
          
        if (!userError && userData && userData.length > 0) {
          otherUser = userData[0];
          setIsOnline(Math.random() > 0.5); 
        }
      }

      let event = null;
      if (conv.event_id) {
        const { data: eventData } = await supabase
          .from('events')
          .select('sport_type')
          .eq('id', conv.event_id);
        event = eventData?.[0];
      }

      setConversation({ ...conv, otherUser, event });
    };

    fetchConversationDetails();
  }, [conversationId, currentUser]);

  const fetchMessages = async () => {
    if (!conversationId) return;
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) {
      console.error('[ChatWindow] Error fetching messages:', error);
      return;
    }
    
    if (data) {
      setMessages(data.reverse());
    }
  };

  const markAsRead = async () => {
    if (!conversationId || !currentUser) return;
    
    const { error } = await supabase
      .from('chat_messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', currentUser.id)
      .eq('is_read', false);
      
    if (error) {
      console.error('[ChatWindow] Error marking messages as read:', error);
    }
  };

  const setupRealtime = () => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`chat_window_${conversationId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          setMessages(prev => {
            const exists = prev.find(m => m.id === payload.new.id || (m.isTemp && m.message_text === payload.new.message_text));
            if (exists) {
              return prev.map(m => m.isTemp && m.message_text === payload.new.message_text ? payload.new : m);
            }
            return [...prev, payload.new];
          });
          
          if (payload.new.sender_id !== currentUser.id) {
            markAsRead();
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setIsPolling(false);
          if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setIsPolling(true);
          startPolling();
        }
      });

    channelRef.current = channel;
  };

  const startPolling = () => {
    if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    pollingIntervalRef.current = setInterval(() => {
      fetchMessages();
    }, 3000);
  };

  useEffect(() => {
    if (!conversation?.id || !currentUser) return;

    fetchMessages();
    markAsRead();
    setupRealtime();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [conversation?.id, currentUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() || sending) return;

    const text = inputText.trim();
    setInputText(''); 
    setSending(true);

    const tempId = `temp-${Date.now()}`;
    const tempMsg = {
      id: tempId,
      conversation_id: conversation.id,
      sender_id: currentUser.id,
      message_text: text,
      message_type: 'text',
      is_read: false,
      created_at: new Date().toISOString(),
      isTemp: true
    };

    setMessages(prev => [...prev, tempMsg]);

    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .insert([{
          conversation_id: conversation.id,
          sender_id: currentUser.id,
          message_text: text,
          message_type: 'text',
          is_read: false
        }])
        .select();

      if (error) throw error;
      setMessages(prev => prev.map(m => m.id === tempId ? data[0] : m));
      
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversation.id);

      if (conversation.otherUser?.email) {
        const res = await sendChatNotificationEmail(
          conversation.otherUser.email,
          conversation.otherUser.full_name,
          currentUser.full_name,
          conversation.event?.sport_type || 'Event',
          text.substring(0, 50) + (text.length > 50 ? '...' : '')
        );
        if (!res.success) {
          console.error("Chat email notification failed:", res.error);
        }
      }
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInputText(text);
      toast({
        title: 'Error sending message',
        description: err.message || 'Please check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleContactClick = () => {
    if (conversation?.otherUser?.id && conversation.otherUser.role === 'doctor') {
      navigate(`/doctor-profile/${conversation.otherUser.id}`);
    } else {
      toast({
        title: "Contact Profile",
        description: "Viewing organizer profiles is coming soon!",
      });
    }
  };

  if (!conversationId) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background text-muted-foreground w-full relative z-10">
        <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
          <MessageSquare className="w-8 h-8 text-muted-foreground" />
        </div>
        <p className="font-semibold text-muted-foreground">Select a chat to start messaging</p>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background w-full relative z-10">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
        <p className="font-medium text-muted-foreground">Loading chat...</p>
      </div>
    );
  }

  const contactName = conversation.otherUser?.full_name || 'Unknown Contact';
  const displayAvatar = conversation.otherUser?.avatar_url;
  const initial = contactName.charAt(0).toUpperCase();

  return (
    <div className="flex flex-col w-full h-full bg-background relative overflow-hidden z-40">
      <div className="flex-none w-full bg-card border-b border-border px-3 py-3 flex items-center justify-between z-30 shadow-sm">
        <div className="flex items-center gap-2 overflow-hidden">
          <button 
            onClick={() => onBack ? onBack() : navigate('/dashboard/chats')} 
            className="flex-shrink-0 hover:bg-muted p-2 rounded-full transition-colors md:hidden"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={handleContactClick}
            title="View profile"
          >
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-secondary-foreground overflow-hidden border-2 border-transparent group-hover:border-primary/20 transition-colors">
                {displayAvatar ? (
                  <img src={displayAvatar} alt={contactName} className="w-full h-full object-cover" />
                ) : (
                  initial
                )}
              </div>
              {isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-background rounded-full"></div>
              )}
            </div>
            
            <div className="flex flex-col justify-center min-w-0">
              <h3 className="font-bold text-foreground text-[15px] leading-tight truncate group-hover:text-primary transition-colors">
                {contactName}
              </h3>
              <p className="text-xs font-medium text-muted-foreground truncate mt-0.5">
                {isOnline ? <span className="text-emerald-600">Online</span> : (conversation.event?.sport_type || 'Offline')}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-shrink-0">
          {isPolling && (
            <div className="flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 px-2 py-1 rounded-full border border-amber-200" title="Real-time disconnected. Polling every 3s.">
              <AlertCircle className="w-3 h-3" />
              <span className="hidden sm:inline font-medium">Reconnecting</span>
            </div>
          )}
          <button 
            className="w-9 h-9 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors"
            onClick={() => {
              toast({
                title: "Options",
                description: "🚧 More options coming soon! 🚀",
              });
            }}
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background z-10 scroll-smooth">
        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUser.id;
          const isSystem = msg.message_type === 'system';

          if (isSystem) {
            return (
              <div key={msg.id} className="flex justify-center my-4">
                <span className="px-4 py-1.5 bg-muted rounded-full text-xs font-semibold text-muted-foreground shadow-sm border border-border">
                  {msg.message_text}
                </span>
              </div>
            );
          }

          return (
            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${msg.isTemp ? 'opacity-70' : ''} mb-2`}>
              <div className="flex items-end gap-2 max-w-[85%] md:max-w-[75%]">
                <div className={`px-4 py-2.5 shadow-sm text-[15px] leading-relaxed break-words whitespace-pre-wrap
                  ${isMe ? 'bg-primary text-primary-foreground rounded-2xl rounded-tr-sm' : 'bg-secondary text-secondary-foreground border border-border rounded-2xl rounded-tl-sm'}
                `}>
                  {msg.message_text}
                </div>
              </div>
              <div className="flex items-center gap-1 mt-1.5 mx-1">
                <span className="text-[10px] font-medium text-muted-foreground">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {isMe && msg.isTemp && <span className="text-[10px] text-primary/70 font-medium">Sending...</span>}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} className="h-2 w-full" />
      </div>

      <div className="flex-none w-full bg-card border-t border-border p-3 sm:p-4 flex items-end gap-2 z-30 pb-[max(env(safe-area-inset-bottom,16px),16px)]">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
          placeholder="Message..."
          className="flex-1 bg-background border border-input rounded-2xl px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none max-h-32 transition-all placeholder:text-muted-foreground text-foreground"
          rows={1}
        />
        <button 
          onClick={handleSend}
          disabled={!inputText.trim() || sending}
          className="flex-shrink-0 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm"
          aria-label="Send Message"
        >
          <Send className="w-5 h-5 ml-0.5" />
        </button>
      </div>
    </div>
  );
};

export default ChatWindow;