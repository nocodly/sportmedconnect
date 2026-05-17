import { supabase } from '@/lib/supabaseClient';

export const createOrGetConversation = async (userId1, userId2, eventId = null) => {
  try {
    // 1. Ensure consistent ordering
    const [u1, u2] = [userId1, userId2].sort();
    console.log(`[chatUtils] Finding conversation for ${u1} and ${u2}`);

    // 2. Query without .single() to avoid 0-row JSON coercion errors
    let query = supabase
      .from('conversations')
      .select('*')
      .eq('user1_id', u1)
      .eq('user2_id', u2);

    if (eventId) {
      query = query.eq('event_id', eventId);
    }

    const { data: existing, error: fetchError } = await query;

    if (fetchError) {
      console.error('[chatUtils] Fetch error:', fetchError);
      throw fetchError;
    }

    // 3. Handle array response
    if (existing && existing.length > 0) {
      console.log(`[chatUtils] Found ${existing.length} existing conversations. Using ID: ${existing[0].id}`);
      return existing[0].id;
    }

    // 4. Create new conversation if none exists
    console.log(`[chatUtils] No conversation found. Creating new one.`);
    const newConvData = { user1_id: u1, user2_id: u2 };
    if (eventId) newConvData.event_id = eventId;

    const { data: newConv, error: insertError } = await supabase
      .from('conversations')
      .insert([newConvData])
      .select('id');

    if (insertError) {
      console.error('[chatUtils] Insert error:', insertError);
      throw insertError;
    }

    console.log(`[chatUtils] Created new conversation ID: ${newConv[0].id}`);
    return newConv[0].id;
  } catch (err) {
    console.error('[chatUtils] Error in createOrGetConversation:', err);
    return null;
  }
};