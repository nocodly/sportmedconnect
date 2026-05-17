# Database Connection Guide & Diagnostics

## Overview
This guide provides instructions and details about the database connection monitoring system in MEDSMC. 
If the application loses connection to Supabase (e.g. pool limits exhausted, network issues, or service degradation), this system automatically detects the issue, stops critical operations like email sending, and alerts the user.

## Symptoms of Connection Issues
- Infinite loading screens during login/signup.
- "Database Connection Unavailable" toasts.
- Red floating indicator at the top of the screen reading "Database Disconnected".
- Failed email operations.
- UI elements not updating.

## Components & Utilities
- **`src/lib/supabaseClient.js`**: Contains core initialization with exponential backoff and listener logic. Exposes `verifySupabaseConnection()`.
- **`src/utils/supabaseHealthCheck.js`**: Runs diagnostic checks against `users`, `events`, `email_logs`, `conversations`, and `chat_messages` tables. Returns a structured JSON report.
- **`src/services/databaseMonitor.js`**: A background singleton service (`dbMonitor`) that polls connection health every 30 seconds and stores a rolling history in `localStorage`.
- **`src/hooks/useDatabaseHealth.js`**: React hook that subscribes to `dbMonitor` for real-time UI updates.
- **`src/components/DatabaseStatusIndicator.jsx`**: Floating UI widget that appears when the database health is anything other than `healthy`.
- **`src/pages/DatabaseStatusPage.jsx`**: A dedicated diagnostic page (`/database-status`) showing logs, history, and ping times for core tables.

## How to Manually Test
1. Navigate to `/database-status` while authenticated.
2. Click **Run Health Check**.
3. Review the logs. If specific tables are failing with `PGRST` errors, check RLS policies in the Supabase Dashboard. If returning standard fetch errors, it is likely a CORS or connection pool limit issue.

## Troubleshooting Connection Issues
1. **Check Dashboard**: Log into the Supabase project dashboard and check Database -> Metrics. Are connection pools exhausted?
2. **Verify Env Variables**: Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct in your deployed environment or `.env.local` file.
3. **Check Edge Functions**: If email fails but DB succeeds, verify the edge function CORS policies. The health check does not poll edge functions, only database tables.
4. **Project Status**: If the Supabase project was paused due to inactivity, resume it from the Supabase dashboard.

## Escalation
If connection remains `disconnected` for more than 5 minutes and manual retries fail:
1. Validate Supabase service status at [status.supabase.com](https://status.supabase.com).
2. Review local network environment (VPNs or firewalls blocking `*.supabase.co`).