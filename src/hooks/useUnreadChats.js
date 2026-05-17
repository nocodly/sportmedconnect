import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export const useUnreadChats = () => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let subscription = null;
    let isMounted = true;

    const setupSubscription = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) return;
        
        // Fetch all conversation IDs where user is a participant
        const { data: convos, error: convError } = await supabase
          .from('conversations')
          .select('id')
          .or(`doctor_id.eq.${user.id},organizer_id.eq.${user.id},user1_id.eq.${user.id},user2_id.eq.${user.id}`);

        if (convError) throw convError;

        const convoIds = convos?.map(c => c.id) || [];

        if (convoIds.length > 0) {
          // Count initial unread messages
          const { count, error: msgError } = await supabase
            .from('chat_messages')
            .select('*', { count: 'exact', head: true })
            .in('conversation_id', convoIds)
            .neq('sender_id', user.id)
            .eq('is_read', false);

          if (msgError) throw msgError;
          
          if (isMounted) {
            setUnreadCount(count || 0);
          }
        } else {
          if (isMounted) setUnreadCount(0);
        }

        const channelName = `unread_messages_${user.id}`;

        // Ensure no previous channel with the same name exists
        supabase.getChannels().forEach(channel => {
          if (channel.topic === `realtime:${channelName}`) {
            supabase.removeChannel(channel);
          }
        });

        // STRICT ORDER: .channel() -> .on() -> .on() -> .subscribe()
        subscription = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'chat_messages' },
            (payload) => {
              if (
                payload.new && 
                payload.new.sender_id !== user.id && 
                convoIds.includes(payload.new.conversation_id) &&
                payload.new.is_read === false
              ) {
                if (isMounted) setUnreadCount(prev => prev + 1);
              }
            }
          )
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'chat_messages' },
            (payload) => {
              if (
                payload.old && 
                payload.new && 
                payload.old.is_read === false && 
                payload.new.is_read === true &&
                payload.new.sender_id !== user.id &&
                convoIds.includes(payload.new.conversation_id)
              ) {
                if (isMounted) setUnreadCount(prev => Math.max(0, prev - 1));
              }
            }
          )
          .subscribe();

      } catch (err) {
        console.error("Error setting up unread chats subscription:", err);
      }
    };

    setupSubscription();

    return () => {
      isMounted = false;
      if (subscription) {
        supabase.removeChannel(subscription);
      }
    };
  }, []);

  return { unreadCount };
};