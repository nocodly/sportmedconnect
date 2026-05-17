import { seedDoctors, seedEvents, seedApplications, seedReviews, seedClients, seedEventRequests } from '@/data/seedData';

export const CITY_LIST = [
  'Munich', 'Berlin', 'Vienna', 'Zurich', 'Prague', 
  'Warsaw', 'Milan', 'Paris', 'Amsterdam', 'Barcelona'
];

export const SPECIALTY_LIST = [
  'General Practice',
  'Pediatrics',
  'Orthopedics',
  'Cardiology',
  'Neurology',
  'Nutrition',
  'Psychology',
  'Emergency Medicine',
  'Physiotherapy',
  'Sports Medicine',
  'traumatologist',
  'rehabilitation_specialist',
  'sports_pharmacologist',
  'biomechanics_specialist',
  'cardiologist_sports',
  'Dermatology',
  'Ophthalmology',
  'Psychiatry',
  'Dentistry',
  'Urology'
];

export const getCitiesList = () => CITY_LIST;
export const getSpecialtyList = () => SPECIALTY_LIST;

const normalizeEvent = (e) => {
  const startTime = e.startTime || (e.eventTime && e.eventTime.includes('-') ? e.eventTime.split('-')[0].trim() : '');
  const endTime = e.endTime || (e.eventTime && e.eventTime.includes('-') ? e.eventTime.split('-')[1].trim() : '');
  
  return {
    ...e,
    sportType: e.sportType || e.sport_type || 'Other',
    salaryAmount: e.salaryAmount !== undefined ? e.salaryAmount : (e.hourly_rate_offered || 0),
    salaryType: e.salaryType || 'per_hour',
    eventDate: e.eventDate || (e.start_datetime ? e.start_datetime.split('T')[0] : ''),
    startTime: startTime,
    endTime: endTime,
    eventTime: startTime && endTime ? `${startTime} - ${endTime}` : (e.eventTime || (e.start_datetime ? e.start_datetime.split('T')[1]?.substring(0, 5) : '')),
    city: e.city || e.event_city || '',
    fullAddress: e.fullAddress || e.event_address || '',
    organizerName: e.organizerName || e.client_name || '',
    organizerRating: e.organizerRating || 4.5,
    urgencyLevel: e.urgencyLevel || 'normal',
    participantsCount: e.participantsCount || e.participants || 1,
    distance: e.distance || `${Math.floor(Math.random() * 15) + 1} km`,
    doctorApplicationsCount: getApplicationCountByEvent(e.id) || 0
  };
};

export const initializeEventOffers = () => {
  const offers = localStorage.getItem('eventOffers');
  if (!offers) {
    localStorage.setItem('eventOffers', JSON.stringify([]));
  }
};

export const initializeStorage = () => {
  const users = localStorage.getItem('users');
  if (!users) {
    const allUsers = [...seedDoctors, ...seedClients];
    localStorage.setItem('users', JSON.stringify(allUsers));
  }

  const eventsStr = localStorage.getItem('events');
  if (!eventsStr) {
    localStorage.setItem('events', JSON.stringify(seedEvents.map(normalizeEvent)));
  } else {
    const existingEvents = JSON.parse(eventsStr);
    const migratedEvents = existingEvents.map(normalizeEvent);
    localStorage.setItem('events', JSON.stringify(migratedEvents));
  }

  const applications = localStorage.getItem('applications');
  if (!applications) {
    localStorage.setItem('applications', JSON.stringify(seedApplications));
  }

  const eventRequests = localStorage.getItem('eventRequests');
  if (!eventRequests) {
    localStorage.setItem('eventRequests', JSON.stringify(seedEventRequests));
  }

  const reviews = localStorage.getItem('reviews');
  if (!reviews) {
    localStorage.setItem('reviews', JSON.stringify(seedReviews));
  }
  
  const emailLog = localStorage.getItem('emailLog');
  if (!emailLog) {
    localStorage.setItem('emailLog', JSON.stringify([]));
  }

  initializeEventOffers();
};

export const getUsers = () => {
  return JSON.parse(localStorage.getItem('users') || '[]');
};

export const getUser = (userId) => {
  const users = getUsers();
  return users.find(u => u.id === userId);
};

export const updateUser = (userId, updates) => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === userId);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    localStorage.setItem('users', JSON.stringify(users));
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (currentUser && currentUser.id === userId) {
      const { password, ...userWithoutPassword } = users[index];
      localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
    }
    
    return users[index];
  }
  return null;
};

export const getEvents = (cityFilter = null) => {
  const events = JSON.parse(localStorage.getItem('events') || '[]').map(normalizeEvent);
  if (cityFilter && cityFilter !== 'all') {
    return events.filter(e => e.city === cityFilter);
  }
  return events;
};

export const getEvent = (eventId) => {
  const events = getEvents();
  return events.find(e => e.id === eventId);
};

export const getClientEvents = (clientId) => {
  const events = getEvents();
  return events
    .filter(e => e.client_id === clientId)
    .sort((a, b) => new Date(a.eventDate || a.start_datetime) - new Date(b.eventDate || b.start_datetime));
};

export const createEvent = (eventData) => {
  if (!eventData.city || !eventData.fullAddress) {
    throw new Error('City and full address are required');
  }

  const events = getEvents();
  const newEvent = normalizeEvent({
    id: `evt${Date.now()}`,
    created_at: new Date().toISOString(),
    ...eventData
  });
  events.push(newEvent);
  localStorage.setItem('events', JSON.stringify(events));
  return newEvent;
};

export const updateEvent = (eventId, updates) => {
  const events = getEvents();
  const index = events.findIndex(e => e.id === eventId);
  if (index !== -1) {
    events[index] = normalizeEvent({ ...events[index], ...updates });
    localStorage.setItem('events', JSON.stringify(events));

    // Send confirmation emails if newly confirmed
    if (updates.status === 'confirmed' && updates.confirmed_doctor) {
      const event = events[index];
      const client = getUser(event.client_id);
      const doctor = getUser(updates.confirmed_doctor);
      if (client && doctor) {
        // Notification should be handled via Edge Functions now
      }
    }

    return events[index];
  }
  return null;
};

/* --- Event Requests --- */
export const getEventRequests = () => {
  return JSON.parse(localStorage.getItem('eventRequests') || '[]');
};

export const getEventRequestsByDoctor = (doctorId) => {
  const requests = getEventRequests();
  return requests
    .filter(r => r.doctor_id === doctorId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

export const getEventRequestsByEvent = (eventId) => {
  const requests = getEventRequests();
  return requests
    .filter(r => r.event_id === eventId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

export const getApplicationCountByEvent = (eventId) => {
  const requests = getEventRequests();
  return requests.filter(r => r.event_id === eventId && (r.status === 'Pending' || r.status === 'Approved')).length;
};

export const getEventRequestByDoctorAndEvent = (doctorId, eventId) => {
  const requests = getEventRequests();
  return requests.find(r => r.doctor_id === doctorId && r.event_id === eventId && (r.status === 'Pending' || r.status === 'Approved')) || null;
};

export const createEventRequest = (requestData) => {
  const requests = getEventRequests();
  
  const existing = requests.find(
    r => r.doctor_id === requestData.doctor_id && 
         r.event_id === requestData.event_id && 
         (r.status === 'Pending' || r.status === 'Approved')
  );
  
  if (existing) {
    return { error: 'You already sent a request for this event.' };
  }
  
  const newRequest = {
    id: `req${Date.now()}`,
    status: 'Pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...requestData
  };
  
  requests.push(newRequest);
  localStorage.setItem('eventRequests', JSON.stringify(requests));

  return newRequest;
};

export const updateEventRequest = (requestId, updates) => {
  const requests = getEventRequests();
  const index = requests.findIndex(r => r.id === requestId);
  if (index !== -1) {
    requests[index] = { 
      ...requests[index], 
      ...updates, 
      updated_at: new Date().toISOString() 
    };
    localStorage.setItem('eventRequests', JSON.stringify(requests));
    return requests[index];
  }
  return null;
};

export const cancelEventRequest = (requestId) => {
  return updateEventRequest(requestId, { status: 'Cancelled' });
};

/* --- Event Offers (Client -> Doctor) --- */
export const getEventOffers = () => {
  return JSON.parse(localStorage.getItem('eventOffers') || '[]');
};

export const getEventOffersByDoctor = (doctorId) => {
  const offers = getEventOffers();
  return offers
    .filter(o => o.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export const getEventOffersByClient = (clientId) => {
  const offers = getEventOffers();
  return offers
    .filter(o => o.clientId === clientId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export const getEventOfferByDoctorAndEvent = (doctorId, eventId) => {
  const offers = getEventOffers();
  return offers.find(o => o.doctorId === doctorId && o.eventId === eventId && o.status === 'pending') || null;
};

export const createEventOffer = (doctorId, clientId, eventId, message = '') => {
  const offers = getEventOffers();
  const newOffer = {
    id: `off${Date.now()}`,
    doctorId,
    clientId,
    eventId,
    status: 'pending',
    message,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  offers.push(newOffer);
  localStorage.setItem('eventOffers', JSON.stringify(offers));
  return newOffer;
};

export const updateEventOfferStatus = (offerId, newStatus) => {
  const offers = getEventOffers();
  const index = offers.findIndex(o => o.id === offerId);
  if (index !== -1) {
    offers[index] = {
      ...offers[index],
      status: newStatus,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('eventOffers', JSON.stringify(offers));
    return offers[index];
  }
  return null;
};

export const validateEventBelongsToClient = (eventId, clientId) => {
  const event = getEvent(eventId);
  if (!event) throw new Error('Event not found');
  if (event.client_id !== clientId) throw new Error('Unauthorized: Event does not belong to this client');
  return event;
};

export const validateDoctorExists = (doctorId) => {
  const doctor = getUser(doctorId);
  if (!doctor || doctor.role !== 'doctor') throw new Error('Doctor not found or invalid role');
  return doctor;
};

export const validateNoDuplicateOffer = (doctorId, eventId) => {
  const existingOffer = getEventOfferByDoctorAndEvent(doctorId, eventId);
  if (existingOffer) throw new Error('A pending offer already exists for this doctor and event');
};

export const createEventOfferAction = async (doctorId, eventId, clientId, message = '') => {
  try {
    const event = validateEventBelongsToClient(eventId, clientId);
    const doctor = validateDoctorExists(doctorId);
    const client = getUser(clientId);
    
    if (!client) throw new Error('Client not found');
    if (!doctor.email) throw new Error('Doctor has no email address configured');
    
    validateNoDuplicateOffer(doctorId, eventId);

    const offer = createEventOffer(doctorId, clientId, eventId, message);
    
    return { 
      success: true, 
      offer, 
      message: 'Offer sent successfully!' 
    };

  } catch (error) {
    return { success: false, error: error.message };
  }
};

/* --- Reviews --- */
export const getReviews = () => {
  return JSON.parse(localStorage.getItem('reviews') || '[]');
};

export const getReviewsByDoctor = (doctorId) => {
  const reviews = getReviews();
  return reviews.filter(r => r.doctor_id === doctorId);
};

export const createReview = (reviewData) => {
  const reviews = getReviews();
  const newReview = {
    id: `rev${Date.now()}`,
    created_at: new Date().toISOString(),
    ...reviewData
  };
  reviews.push(newReview);
  localStorage.setItem('reviews', JSON.stringify(reviews));
  
  const doctorReviews = reviews.filter(r => r.doctor_id === reviewData.doctor_id);
  const avgRating = doctorReviews.reduce((sum, r) => sum + r.rating, 0) / doctorReviews.length;
  
  updateUser(reviewData.doctor_id, {
    avg_rating: parseFloat(avgRating.toFixed(1)),
    rating_count: doctorReviews.length
  });
  
  return newReview;
};

export const canClientReviewDoctor = (clientId, doctorId) => {
  const events = getEvents();
  const clientEvents = events.filter(
    e => e.client_id === clientId && 
         e.confirmed_doctor === doctorId && 
         (e.status === 'confirmed' || e.status === 'completed')
  );
  return clientEvents.length > 0;
};