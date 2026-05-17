export const isValidOfferStatus = (status) => {
  return ['pending', 'accepted', 'declined'].includes(status);
};

export const isValidEventOffer = (offer) => {
  if (!offer || typeof offer !== 'object') return false;
  
  const requiredFields = ['id', 'doctorId', 'clientId', 'eventId', 'status', 'createdAt'];
  const hasAllFields = requiredFields.every(field => field in offer);
  
  if (!hasAllFields) return false;
  
  return isValidOfferStatus(offer.status);
};

export const formatOfferForDisplay = (offer, event, doctor, client) => {
  return {
    ...offer,
    eventDetails: event ? {
      title: event.sportType || event.sport,
      date: event.eventDate || event.start_datetime,
      city: event.city,
      salary: event.salaryAmount,
      salaryType: event.salaryType === 'fixed' ? 'Fixed' : 'Per Hour'
    } : null,
    doctorDetails: doctor ? {
      name: doctor.name,
      specialty: doctor.doctor_specialty || doctor.speciality
    } : null,
    clientDetails: client ? {
      name: client.name || client.client_name
    } : null,
    isPending: offer.status === 'pending',
    isAccepted: offer.status === 'accepted',
    isDeclined: offer.status === 'declined',
    formattedDate: new Date(offer.createdAt).toLocaleDateString()
  };
};