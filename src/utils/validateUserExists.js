import { supabase } from '@/lib/supabaseClient';

/**
 * Validates if a user exists in the users table
 * @param {string} userId - The user ID to check
 * @returns {Promise<{exists: boolean, error: string|null}>}
 */
export const validateUserExists = async (userId) => {
  if (!userId) {
    return { exists: false, error: 'No user ID provided' };
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return { exists: false, error: 'User record not found in the database.' };
    }

    return { exists: true, error: null };
  } catch (err) {
    console.error('Validation error:', err);
    return { exists: false, error: err.message || 'Failed to validate user existence.' };
  }
};