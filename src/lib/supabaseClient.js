import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://wnyemzkuazdndulvtzvv.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndueWVtemt1YXpkbmR1bHZ0enZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNDMzMzEsImV4cCI6MjA4ODcxOTMzMX0.oo1KvQLbIK-shYSTEUf2NghsqQPSu0mSttb7Oodb93o";

if (!supabaseUrl || !supabaseAnonKey) {
   console.error("Supabase credentials are missing. Check your .env.local file or environment variables.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
   auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
   },
   realtime: {
      params: {
         eventsPerSecond: 10,
      }
   },
});

let connectionStatus = 'unknown';
const listeners = new Set();

export const notifyListeners = (status) => {
   connectionStatus = status;
   listeners.forEach(listener => listener(status));
};

export const subscribeToConnectionStatus = (callback) => {
   listeners.add(callback);
   callback(connectionStatus);
   return () => listeners.delete(callback);
};

export const getConnectionStatus = () => connectionStatus;

export const verifySupabaseConnection = async (maxRetries = 5) => {
   const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

   for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
         console.log(`[Supabase] Verifying connection (Attempt ${attempt}/${maxRetries})...`);
         const controller = new AbortController();
         const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

         const { error } = await supabase.from('users').select('id').limit(1).abortSignal(controller.signal);
         clearTimeout(timeoutId);

         if (error && error.code !== 'PGRST116') {
            console.warn(`[Supabase] Connection check error:`, error.message);
            throw error;
         }

         console.log(`[Supabase] Connection verified successfully.`);
         notifyListeners('connected');
         return true;
      } catch (err) {
         console.error(`[Supabase] Connection check failed on attempt ${attempt}:`, err.message || err);

         if (attempt === maxRetries) {
            notifyListeners('disconnected');
            return false;
         }

         const backoffTime = Math.min(1000 * Math.pow(2, attempt), 10000); // Exponential backoff up to 10s
         console.log(`[Supabase] Retrying in ${backoffTime}ms...`);
         await wait(backoffTime);
      }
   }
   return false;
};

// Automatic reconnection attempt every 60 seconds if disconnected
setInterval(async () => {
   if (connectionStatus === 'disconnected') {
      console.log('[Supabase] Auto-reconnecting...');
      await verifySupabaseConnection(1);
   }
}, 60000);