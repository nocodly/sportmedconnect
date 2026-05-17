import { useMemo } from 'react';

export const useEventFiltering = (events, doctorProfile, filters) => {
  return useMemo(() => {
    if (!events) return { filteredEvents: [], specialtyCountMap: {} };

    // 1. Base filter: ONLY show events with status="open"
    const openEvents = events.filter(e => e.status === 'open');

    // 2. Apply non-specialty filters to calculate specialty counts accurately
    const eventsMatchingOtherFilters = openEvents.filter(event => {
      // City filter
      if (filters.city && filters.city.trim() !== '') {
        const searchCity = filters.city.toLowerCase().trim();
        if (!event.city || !event.city.toLowerCase().includes(searchCity)) {
          return false;
        }
      }

      // Compensation filter
      if (filters.minCompensation !== undefined || filters.maxCompensation !== undefined) {
        const rate = Number(event.offered_hourly_rate_usd || event.salaryAmount || 0);
        const min = Number(filters.minCompensation || 0);
        const max = Number(filters.maxCompensation || 10000);
        const effectiveMax = max >= 10000 ? Infinity : max;

        if (rate < min || rate > effectiveMax) {
          return false;
        }
      }

      // Date Filter (preserving existing functionality if used)
      if (filters.fromDate) {
        const from = new Date(filters.fromDate).getTime();
        const eventDate = new Date(event.eventDate || event.date_from || event.start_datetime).getTime();
        if (eventDate < from) return false;
      }
      if (filters.toDate) {
        const to = new Date(filters.toDate).getTime();
        const eventDate = new Date(event.eventDate || event.date_from || event.start_datetime).getTime();
        if (eventDate > to) return false;
      }

      return true;
    });

    // 3. Calculate specialtyCountMap based ONLY on events that passed location/compensation filters
    const specialtyCountMap = {};
    eventsMatchingOtherFilters.forEach(e => {
      const spec = e.required_speciality;
      if (spec) {
        specialtyCountMap[spec] = (specialtyCountMap[spec] || 0) + 1;
      }
    });

    // 4. Finally, apply specialization filter to get final filteredEvents
    let finalEvents = eventsMatchingOtherFilters;
    if (filters.specialties && filters.specialties.length > 0) {
      finalEvents = finalEvents.filter(event => 
        event.required_speciality && filters.specialties.includes(event.required_speciality)
      );
    }

    // Enhance with priority for displaying
    const enhancedEvents = finalEvents.map(event => {
      let priority = 3; // Default
      if (doctorProfile?.doctor_speciality && event.required_speciality && doctorProfile.doctor_speciality === event.required_speciality) {
        priority = 1; // Recommended
      } else if (doctorProfile?.city && event.city && doctorProfile.city.toLowerCase() === event.city.toLowerCase()) {
        priority = 2; // Nearby
      }
      return { ...event, priority, distance: null };
    });

    // Sort by priority
    enhancedEvents.sort((a, b) => a.priority - b.priority);

    return {
      filteredEvents: enhancedEvents,
      specialtyCountMap
    };
  }, [events, doctorProfile, filters]);
};