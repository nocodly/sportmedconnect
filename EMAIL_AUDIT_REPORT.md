# MEDSMC Email Functionality Audit Report

## 1. Email Sending Functions
The codebase heavily relies on a centralized email service that proxies requests to Supabase Edge Functions.

### `src/utils/emailService.js`
This file acts as the primary registry for email templates and sending logic. All functions ultimately route through `sendEmailPayload`, which invokes the `send-email-supabase` edge function.
*   **`sendWelcomeEmail`**: Sends a welcome email upon successful registration.
*   **`sendApplicationSubmittedEmail`**: Notifies a doctor that their application was submitted.
*   **`sendApplicationNotificationEmail`**: Notifies an organizer of a new application.
*   **`sendEventOrganizerNotificationEmail`**: Notifies an organizer of event updates.
*   **`sendDoctorSelectedEmail`**: Notifies a doctor they were selected for an event.
*   **`sendApplicationRejectedEmail`**: Notifies a doctor of rejection.
*   **`sendReviewNotificationEmail`**: Notifies a doctor when they receive a review.
*   **`sendJobOfferEmail`**: Sends a job offer to a doctor from a client.
*   **`sendChatNotificationEmail`**: Sends offline chat notifications.
*   **`sendEmail` / `sendEmailPayload`**: Base functions interacting with `supabase.functions.invoke("send-email-supabase", ...)`

### `src/services/jobOfferService.js`
Acts as a wrapper for job-offer specific emails, utilizing `sendEmail` from `emailService.js`.
*   **`sendJobOfferEmail`**: Sends the initial job offer.
*   **`sendAcceptanceEmail`**: Notifies organizer of offer acceptance.
*   **`sendRejectionEmail`**: Notifies organizer of offer rejection.
*   **`sendSelectionEmail`**: Notifies doctor of final selection.

### Supabase Edge Functions
The following relevant edge functions exist in the Supabase project:
*   `send-email-supabase` (Primary active endpoint)
*   `send-welcome-email` (Used directly by signup forms)
*   `send-email-resend`, `send-email`, `send-job-offer-email`, `send-doctor-applied-email`, `send-doctor-selected-email`, `send-generic-email`, `send-selection-email` (Appears to be legacy or alternative endpoints)

---

## 2. Registration Flow
**Status:** Working, but inconsistent implementation.
Email validation is enforced via React state validation before submission.

*   **`src/pages/ClientSignupPage.jsx` & `src/pages/DoctorSignupPage.jsx`**:
    *   Calls `sendWelcomeEmail(email, full_name, role)` from `emailService.js` (which uses `send-email-supabase`).
*   **`src/components/ClientSignupForm.jsx` & `src/components/DoctorSignupForm.jsx`**:
    *   *Inconsistency:* These components bypass `emailService.js` and directly invoke a different edge function: `supabase.functions.invoke('send-welcome-email', ...)`

---

## 3. SMS / OTP Flow
**Status:** Not Implemented in Custom Code.
*   No custom SMS sending functions (Twilio, SNS, etc.) or OTP generators were found in the codebase.
*   If phone verification or OTP exists, it is handled entirely natively by Supabase Auth (not visible in custom UI flows).

---

## 4. Other Email Triggers
**Status:** Actively implemented across major user interactions.

*   **Event Applications (`src/components/EventRequestModal.jsx`)**: 
    *   Triggers `sendApplicationSubmittedEmail` (to Doctor).
    *   Triggers `sendApplicationNotificationEmail` (to Organizer).
*   **Job Offers (`src/components/OfferJobModal.jsx`)**: 
    *   Triggers `sendJobOfferEmail` via `jobOfferService.js`.
*   **Reviews (`src/components/ReviewModal.jsx`)**: 
    *   Triggers `sendReviewNotificationEmail` (to Doctor).
*   **Chat Messages (`src/components/ChatWindow.jsx`)**:
    *   Triggers `sendChatNotificationEmail` to offline users when a new message is sent.
*   **Password Reset**:
    *   Not explicitly found in custom UI components. Likely handled by native Supabase Auth endpoints or missing from the current front-end implementation.

---

## 5. Email Configuration
**Status:** Configured securely via Supabase Secrets.

*   **Environment Variables (`.env.local`)**:
    *   Contains only standard `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. No email secrets are exposed to the client.
*   **Supabase Secrets (Backend)**:
    *   The database holds multiple SMTP and Resend secrets: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE`, and `RESEND_API_KEY`.
    *   This indicates the Edge Functions are properly configured to use either an SMTP relay or the Resend API to dispatch emails.
*   **Hardcoded Emails**:
    *   No hardcoded test email addresses were found in the production email payloads. Email addresses are dynamically pulled from user profiles or auth states.

---

## 6. Recommendations & Potential Issues
1.  **Standardize Welcome Emails**: `ClientSignupForm.jsx` and `DoctorSignupForm.jsx` directly call the `send-welcome-email` edge function, whereas the Page equivalents use `emailService.js` (which calls `send-email-supabase`). Standardize all flows to use `emailService.js` to ensure consistent templating and error handling.
2.  **Missing Password Reset Flow**: A custom "Forgot Password" UI flow triggering a password reset email appears to be missing from the provided components.
3.  **Edge Function Clutter**: There are multiple email-related edge functions (`send-email`, `send-email-resend`, `send-job-offer-email`). If `send-email-supabase` is the unified gateway, the others should be deprecated/cleaned up to prevent confusion.
4.  **Error Handling**: Most email triggers are wrapped in `try/catch` blocks that log to the console but do not necessarily alert the user if an email fails to send (which is generally good UX to prevent blocking core app logic, but could lead to silent failures).