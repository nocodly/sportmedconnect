import { supabase } from '@/lib/supabaseClient';

export const checkDatabaseHealth = async (userId = null, email = null) => {
  try {
    const { error: tableError } = await supabase
      .from('users')
      .select('id')
      .limit(1);

    if (tableError) {
      return { healthy: false, error: tableError };
    }

    if (userId) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      if (userError) {
        return { healthy: false, error: userError };
      }

      if (userData) {
        return { healthy: true, userExists: true, data: userData };
      }

      if (email) {
        const { error: insertError } = await supabase
          .from('users')
          .insert([{ 
            id: userId, 
            email: email, 
            role: 'client',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }]);
          
        if (insertError) {
          if (insertError.code === '23505') {
            return { healthy: true, userExists: true };
          }
          return { healthy: false, error: insertError, userExists: false };
        }
        return { healthy: true, userExists: true };
      }
      return { healthy: true, userExists: false };
    }

    return { healthy: true };
  } catch (err) {
    return { healthy: false, error: err };
  }
};