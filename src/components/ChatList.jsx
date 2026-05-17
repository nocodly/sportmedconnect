import React, { useState, useEffect, useRef } from 'react';
import { Search, MessageSquare } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const ChatList = ({ selectedId }) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const channelsRef = useRef([]);

  useEffect(() => {
    if (currentUser?.id) {
      fetchConversations();
      
      const convChannel = supabase
        .channel('chat_list_conversations')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, () => {
          fetchConversations();
        })
        .subscribe();

      const msgChannel = supabase
        .channel('chat_list_messages')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, () => {
          fetchConversations();
        })
        .subscribe();

      channelsRef.current = [convChannel, msgChannel];

      return () => {
        channelsRef.current.forEach(channel => supabase.removeChannel(channel));
      };
    }
  }, [currentUser]);

  const fetchConversations = async () => {
    try {
      console.log('[ChatList] Fetching conversations for user:', currentUser.id);
      
      const { data: convos, error } = await supabase
        .from('conversations')
        .select(`
          id,
          event_id,
          updated_at,
          doctor_id,
          organizer_id,
          user1_id,
          user2_id
        `)
        .or(`doctor_id.eq.${currentUser.id},organizer_id.eq.${currentUser.id},user1_id.eq.${currentUser.id},user2_id.eq.${currentUser.id}`)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('[ChatList] Error fetching conversations:', error);
        throw error;
      }

      if (!convos || convos.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      const enrichedConvos = await Promise.all(convos.map(async (conv) => {
        // Determine the other user's ID
        let otherUserId = null;
        if (conv.user1_id && conv.user2_id) {
          otherUserId = conv.user1_id === currentUser.id ? conv.user2_id : conv.user1_id;
        } else {
          otherUserId = conv.doctor_id === currentUser.id ? conv.organizer_id : conv.doctor_id;
        }
        
        let otherUser = { full_name: 'Unknown User' };
        if (otherUserId) {
          const { data: userData } = await supabase
            .from('users')
            .select('full_name, avatar_url')
            .eq('id', otherUserId)
            .single();
          if (userData) otherUser = userData;
        }

        let event = { sport_type: 'General Chat' };
        if (conv.event_id) {
          const { data: eventData } = await supabase
            .from('events')
            .select('sport_type')
            .eq('id', conv.event_id)
            .single();
          if (eventData) event = eventData;
        }

        const { data: lastMsgData, error: msgError } = await supabase
          .from('chat_messages')
          .select('message_text, created_at, message_type')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1);
          
        const lastMsg = lastMsgData && lastMsgData.length > 0 ? lastMsgData[0] : null;

        const { count: unreadCount } = await supabase
          .from('chat_messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id)
          .neq('sender_id', currentUser.id)
          .eq('is_read', false);

        return {
          ...conv,
          otherUser,
          event,
          lastMessage: lastMsg,
          unreadCount: unreadCount || 0
        };
      }));

      // Sort again just to be safe, using last message date or updated_at
      enrichedConvos.sort((a, b) => {
        const dateA = a.lastMessage?.created_at || a.updated_at;
        const dateB = b.lastMessage?.created_at || b.updated_at;
        return new Date(dateB) - new Date(dateA);
      });

      setConversations(enrichedConvos);
    } catch (err) {
      console.error('[ChatList] Exception during fetch:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const filteredConversations = conversations.filter(c => 
    c.otherUser.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.event.sport_type || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full w-full bg-background border-r border-border">
      <div className="p-4 border-b border-border flex-shrink-0 bg-background">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search messages..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/50 border-none h-10 w-full"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground text-sm font-medium">Loading chats...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
            <MessageSquare className="w-10 h-10 mb-3 text-muted-foreground/50" />
            <p className="font-semibold text-foreground mb-1">No chats found</p>
            <p className="text-sm">When you apply for events or receive offers, your chats will appear here.</p>
          </div>
        ) : (
          filteredConversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => navigate(`/dashboard/chats/${conv.id}`)}
              className={`w-full text-left p-4 border-b border-border flex items-start gap-3 transition-colors ${
                selectedId === conv.id ? 'bg-secondary' : 'hover:bg-muted/50'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-secondary flex-shrink-0 flex items-center justify-center font-bold text-secondary-foreground overflow-hidden border border-border shadow-sm">
                {conv.otherUser.avatar_url ? (
                  <img src={conv.otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  (conv.otherUser.full_name || 'U').charAt(0).toUpperCase()
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className="font-bold text-foreground truncate pr-2 text-sm">{conv.otherUser.full_name}</h4>
                  <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                    {formatTime(conv.lastMessage?.created_at || conv.updated_at)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-primary mb-1 truncate">
                  {conv.event.sport_type || 'Event'}
                </p>
                <div className="flex justify-between items-center gap-2">
                  <p className={`text-sm truncate ${conv.unreadCount > 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                    {conv.lastMessage?.message_type === 'system' ? 'System message' : 
                     conv.lastMessage?.message_text || 'No messages yet'}
                  </p>
                  {conv.unreadCount > 0 && (
                    <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default ChatList;