# MedSport Email Notification System Analysis

## 1. Current Email Notifications Implemented
The application centralizes email dispatching through `src/utils/emailService.js`. The core function is `sendEmail`, which acts as a wrapper for the Supabase Edge Function `send-generic-email`. 

Specific wrapper functions include:
- `sendWelcomeEmail`: Sends a welcome message upon user registration.
- `sendApplicationNotificationEmail`: Notifies a client when a doctor applies to their event.
- `sendDoctorSelectedEmail`: Notifies a doctor that they have been selected/confirmed for an event.
- `sendOfferEmail`: Sends a direct job invitation from a client to a specific doctor.
- `sendReviewNotificationEmail`: Notifies a doctor when a client leaves a review.
- `sendEventConfirmationEmail`: Confirms the successful creation of an event for a client.

## 2. Email Recipients & Triggers
- **Doctors:** 
  - Receive Welcome emails upon signup.
  - Receive Selection emails when a client accepts their application.
  - Receive Job Offers when a client manually invites them (`OfferJobModal.jsx`).
  - Receive Review notifications when a client posts a review (`ReviewModal.jsx`).
- **Clients (Organizers):**
  - Receive Welcome emails upon signup.
  - Receive Event Confirmation emails upon creating a new event.
  - Receive Application notifications when a doctor applies to their open event.

## 3. Email Content
All email templates are currently defined as simple HTML template strings within `emailService.js`.
- **Dynamic Content:** Injects parameters like `name`, `role`, `doctorName`, `clientName`, and `eventDetails?.title`.
- **Personalization:** Basic personalization using template literals (e.g., `<h1>Welcome to MedSport!</h1> <p>Hi ${name},</p>`). 
- **Formatting:** Plain HTML tags (`<h1>`, `<p>`, `<ul>`, `<li>`). No complex CSS styling or external templates are currently implemented.

## 4. Email Delivery Method
- **Frontend to Edge:** The frontend does not send emails directly. It invokes a Supabase Edge Function via `supabase.functions.invoke('send-generic-email', { body: {...} })`.
- **Edge to SMTP:** The Edge Function utilizes Supabase Secrets (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE`) to dispatch the email, likely using a Deno-compatible SMTP client.

## 5. Edge Functions & Backend Integration
While the Supabase project contains multiple Edge Functions (`send-job-offer-email`, `send-email`, `send-doctor-applied-email`, `send-doctor-selected-email`, `notify-matching-doctors`, etc.), the frontend `emailService.js` has been refactored to route **all** emails through a single `send-generic-email` Edge Function. 

The payload sent to `send-generic-email` includes:
- `to`: Recipient email address
- `subject`: Email subject line
- `html`: The compiled HTML body
- `user_id`: For tracking/logging purposes
- `email_type`: Categorization string (e.g., 'welcome', 'invitation', 'review')

## 6. Current System State
- **Error Handling & Logging:** If the Edge Function invocation fails, the `sendEmail` function catches the error and writes a fallback log entry directly into the `email_logs` database table (recording `user_id`, `email`, `type`, and `status: 'failed'`).
- **Consolidation:** The system relies heavily on `send-generic-email`. The other specialized Edge Functions (e.g., `send-welcome-email`, `notify-new-event`) appear to be deprecated or bypassed by the current frontend implementation.
- **Success Tracking:** Edge function success is logged to the console, but successful dispatches are not explicitly written to the `email_logs` table by the frontend (only failures are logged by the catch block).

## 7. Workflow Summary
1. **User Action:** E.g., Client clicks "Send Offer" in `OfferJobModal.jsx`.
2. **Frontend Wrapper:** Component calls `sendOfferEmail(...)` in `emailService.js`.
3. **Template Compilation:** `emailService.js` generates the HTML string.
4. **Edge Invocation:** `emailService.js` calls `send-generic-email` Edge Function with the payload.
5. **Delivery:** Edge Function connects to SMTP server using environment secrets and sends the email.
6. **Result Handling:** 
   - *Success:* Returns `{ success: true }` to the component.
   - *Failure:* Frontend catches the error, logs the failure to the `email_logs` table, and returns `{ success: false }`.