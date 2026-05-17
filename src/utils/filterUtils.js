export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export const matchesSpecialty = (doctorSpecialty, eventSpecialty) => {
  if (!doctorSpecialty || !eventSpecialty) return false;
  return doctorSpecialty.toLowerCase().trim() === eventSpecialty.toLowerCase().trim();
};

export const formatCompensationRange = (min, max) => {
  if (min === max) return `$${min}/hr`;
  return `$${min} - $${max}/hr`;
};

export const getPriorityLevel = (doctorCity, eventCity, doctorSpecialty, eventSpecialty) => {
  const isSameCity = doctorCity && eventCity && doctorCity.toLowerCase().trim() === eventCity.toLowerCase().trim();
  const isMatchSpecialty = matchesSpecialty(doctorSpecialty, eventSpecialty);
  
  if (isSameCity && isMatchSpecialty) return 1;
  if (isSameCity && !isMatchSpecialty) return 2;
  if (!isSameCity && isMatchSpecialty) return 3;
  return 4;
};

export const filterEventsBySpecialization = (events, specialties) => {
  if (!specialties || specialties.length === 0) return events;
  return events.filter(e => specialties.some(s => matchesSpecialty(s, e.required_speciality)));
};

export const filterEventsByDateRange = (events, fromDate, toDate) => {
  return events.filter(e => {
    const eventDate = new Date(e.date_from || e.event_date);
    if (fromDate && eventDate < new Date(fromDate)) return false;
    if (toDate && eventDate > new Date(toDate)) return false;
    return true;
  });
};

export const filterEventsByCompensation = (events, minRate, maxRate) => {
  return events.filter(e => {
    const rate = parseFloat(e.offered_hourly_rate_usd || 0);
    if (minRate && rate < minRate) return false;
    if (maxRate && rate > maxRate) return false;
    return true;
  });
};

export const filterEventsByLocation = (events, city, radiusKm, doctorLat, doctorLon) => {
  return events.filter(e => {
    if (city && e.city && e.city.toLowerCase() !== city.toLowerCase()) return false;
    if (radiusKm && doctorLat && doctorLon && e.latitude && e.longitude) {
      const dist = calculateDistance(doctorLat, doctorLon, e.latitude, e.longitude);
      if (dist !== null && dist > radiusKm) return false;
    }
    return true;
  });
};