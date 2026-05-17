# Location & Geocoding Integration Checklist

This document serves as a manual verification checklist to ensure the location and geocoding system functions correctly across the platform.

### Database Updates
- [ ] `users` table contains `country`, `full_address`, `latitude`, `longitude` columns.
- [ ] `events` table contains `country`, `full_address`, `latitude`, `longitude` columns.

### Profile Editing (Doctor & Client)
- [ ] **Doctor Profile:** A doctor can successfully open `DoctorEditProfilePage`.
- [ ] **Doctor Profile:** The new `LocationFormSection` is visible with Country, City, and Full Address fields.
- [ ] **Doctor Profile:** Selecting a country from the dropdown works.
- [ ] **Doctor Profile:** Typing in the Full Address field triggers the Nominatim autocomplete dropdown.
- [ ] **Doctor Profile:** Selecting an address from the dropdown automatically sets map coordinates (latitude/longitude) internally.
- [ ] **Doctor Profile:** Attempting to save without Country, City, or Full Address triggers a validation error toast.
- [ ] **Doctor Profile:** Saving with valid location data successfully updates the `users` table in Supabase.
- [ ] **Client Profile:** A client can successfully open the edit mode in `ClientProfilePage`.
- [ ] **Client Profile:** The `LocationFormSection` behaves exactly as described for the doctor profile.
- [ ] **Client Profile:** Saving profile updates the `users` table with location data successfully.
- [ ] **Client Profile:** The static profile view (non-edit mode) displays the newly saved address/city/country string format.

### Event Management
- [ ] **Create Event:** A client can access `CreateEventPage` and see the new `LocationFormSection`.
- [ ] **Create Event:** Autocomplete for the event address works.
- [ ] **Create Event:** Validation prevents creation if location fields are missing.
- [ ] **Create Event:** Creating the event successfully stores the coordinates and location data in the `events` table in Supabase.
- [ ] **Edit Event:** Accessing `EventEditPage` successfully pre-fills the location data (Country, City, Full Address) if they exist.
- [ ] **Edit Event:** The user can update the address, trigger geocoding, and save the updated location.
- [ ] **Edit Event:** Saving updates the specific event record in Supabase.

### System & Performance
- [ ] **Debouncing:** Rapid typing in the address field only triggers a network request after a brief pause, preventing API spam to Nominatim.
- [ ] **Resilience:** If Nominatim API is slow or fails, an appropriate error message is shown under the address input, and the app does not crash.
- [ ] **Backward Compatibility:** Existing profiles or events without country/address fields still render correctly without throwing errors.