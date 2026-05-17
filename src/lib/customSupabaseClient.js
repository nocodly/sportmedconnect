import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wnyemzkuazdndulvtzvv.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndueWVtemt1YXpkbmR1bHZ0enZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNDMzMzEsImV4cCI6MjA4ODcxOTMzMX0.oo1KvQLbIK-shYSTEUf2NghsqQPSu0mSttb7Oodb93o';

const customSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export default customSupabaseClient;

export { 
    customSupabaseClient,
    customSupabaseClient as supabase,
};
