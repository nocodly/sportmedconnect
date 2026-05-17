# Role Toggle & Doctor Profile System Analysis

## 1. Executive Summary
The MedSport application implements a dual-role system (Doctor and Client/Patient). Users can toggle between these roles via a `RoleSwitcher` component. However, a significant architectural gap exists: while the `users` table tracks the primary role assigned at signup, the application expects a corresponding record in a specialized `doctors` table for any user acting in the "Doctor" capacity. When a user who signed up as a "Client" toggles to the "Doctor" role, several components fail or show empty states because the necessary entry in the `doctors` table does not exist, and the system does not automatically provision it upon role switching.

---

## 2. Current Role Toggle Flow
1.  **UI Interaction:** User clicks the `Switch` in `RoleSwitcher.jsx`.
2.  **State Update:** The `switchRole` function in `RoleContext.jsx` is called.
3.  **Persistence:** 
    *   The `currentRole` state is updated in React context.
    *   The value is persisted to `localStorage` under the key `appRole`.
4.  **Database Sync:** **None.** The `role` column in the `users` table (Supabase) is **not** updated when a user toggles their view role. It remains set to the role chosen during the initial signup.
5.  **Component Re-render:** The `Header.jsx` and main routing logic react to the `currentRole` change, often redirecting the user to a different dashboard (e.g., from `ClientDashboard` to `DoctorDashboard`).

---

## 3. Data Model Analysis
*   **`public.users` table:** Contains core identity data (`id`, `email`, `full_name`, `role`, `city`, `doctor_speciality`, etc.). Every authenticated user has exactly one record here.
*   **`public.doctors` table:** Contains role-specific metadata (`id` (FK), `specialties` (JSONB), `sports_types` (JSONB)). 
*   **The Mismatch:** 
    *   `DoctorSignupForm.jsx` (Lines 48-61) creates the `users` record and then relies on the Edge Function `send-welcome-email`. It does **not** explicitly insert into the `doctors` table during the signup flow in the frontend code provided (though `DoctorProfileEditPage.jsx` does handle it later).
    *   `ClientSignupForm.jsx` only creates the `users` record.
    *   When a Client toggles to Doctor, they have a `users` record where `role = 'client'`, but no `doctors` record exists.

---

## 4. Identified Problems & Root Causes

### A. Missing "doctors" Table Record
*   **File:** `src/pages/DoctorProfilePage.jsx` (Lines 83-88)
*   **Issue:** The code performs a `.maybeSingle()` on the `doctors` table. If a user toggles to Doctor but hasn't "upgraded" their profile, `docData` is null.
*   **Root Cause:** There is no "Auto-Provisioning" logic. The system assumes if you are in the Doctor role, you must already have a record in the `doctors` table.

### B. UI/UX "Ghost" State
*   **File:** `src/pages/DoctorDashboard.jsx` (Lines 40-52)
*   **Issue:** The dashboard fetches `doctor_responses`. If a Client-turned-Doctor views this, it will simply be empty. While not a crash, it's a "cold start" problem where the user is presented with a doctor's interface but has no specialized profile data (specialties, sports types).

### C. Filtering Failures
*   **File:** `src/components/FilterPanel.jsx` (Lines 34-45)
*   **Issue:** This component fetches `latitude`, `longitude`, and `doctor_speciality` from the `users` table. If a Client (who didn't provide a `doctor_speciality` during signup) toggles to Doctor, the `filters.showOnlyMatching` feature will fail because `currentUser.doctor_speciality` is undefined or empty.

### D. Update vs Insert Logic
*   **File:** `src/pages/DoctorProfileEditPage.jsx` (Lines 118-135)
*   **Issue:** The code attempts an `.update()` on the `doctors` table. If the record doesn't exist (because the user was originally a Client), the update fails silently or returns an error. The current implementation has a "fallback" insert, which is good, but it requires the user to manually visit the "Edit Profile" page to trigger it.

---

## 5. Recommended Fixes

### 1. Lazy Profile Creation (Recommended)
Modify the `DoctorProfilePage.jsx` or a shared hook to check if a `doctors` record exists when `currentRole === 'doctor'`. If it doesn't, automatically create an empty one.