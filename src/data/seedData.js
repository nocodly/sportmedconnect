export const seedDoctors = [
  {
    id: 'doc1',
    email: 'doctor1@example.com',
    password: 'password123',
    role: 'doctor',
    name: 'Dr. Olena Kovalenko',
    doctor_specialty: 'Sports Medicine',
    sports: ['Football', 'Basketball', 'Running'],
    doctor_city: 'Berlin',
    bio: 'Experienced sports medicine specialist with 10+ years of experience. Focused on injury prevention and rehabilitation.',
    hourly_rate: 150,
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=doc1',
    certificates: ['Sports Medicine Certification', 'Physical Therapy License'],
    avg_rating: 4.8,
    rating_count: 24,
    created_at: '2024-01-15T10:00:00Z'
  },
  {
    id: 'doc2',
    email: 'doctor2@example.com',
    password: 'password123',
    role: 'doctor',
    name: 'Dr. Andriy Shevchenko',
    doctor_specialty: 'Physiotherapy',
    sports: ['Tennis', 'Swimming', 'Cycling'],
    doctor_city: 'Munich',
    bio: 'Certified physiotherapist specializing in sports injuries and recovery programs.',
    hourly_rate: 120,
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=doc2',
    certificates: ['Physiotherapy Certification', 'Massage Therapy License'],
    avg_rating: 4.6,
    rating_count: 18,
    created_at: '2024-02-01T10:00:00Z'
  }
];

export const seedEvents = [
  {
    id: 'evt1',
    client_id: 'client1',
    client_name: 'Bohdan Melnyk',
    sportType: 'Football',
    event_required_specialty: 'Sports Medicine',
    eventDate: '2026-03-10',
    eventTime: '14:00',
    start_datetime: '2026-03-10T14:00:00Z',
    end_datetime: '2026-03-10T16:00:00Z',
    participantsCount: 22,
    city: 'Berlin',
    fullAddress: 'Olympiastadion, Olympischer Platz 3',
    distance: '3 km',
    organizerName: 'FC Berlin Amateurs',
    organizerRating: 4.8,
    doctorApplicationsCount: 3,
    urgencyLevel: 'normal',
    geo: { lat: 52.5147, lng: 13.2394 },
    notes: 'Professional training session, need medical supervision',
    salaryAmount: 150,
    salaryType: 'per_hour',
    status: 'open',
    confirmed_doctor: null,
    created_at: '2026-03-01T10:00:00Z'
  },
  {
    id: 'evt2',
    client_id: 'client2',
    client_name: 'Oksana Lysenko',
    sportType: 'Tennis',
    event_required_specialty: 'Physiotherapy',
    eventDate: '2026-03-12',
    eventTime: '10:00',
    start_datetime: '2026-03-12T10:00:00Z',
    end_datetime: '2026-03-12T12:00:00Z',
    participantsCount: 8,
    city: 'Munich',
    fullAddress: 'Tennis Club Munich, Werner-Heisenberg-Allee 25',
    distance: '8 km',
    organizerName: 'Oksana Lysenko',
    organizerRating: 4.5,
    doctorApplicationsCount: 1,
    urgencyLevel: 'urgent',
    geo: { lat: 48.2188, lng: 11.6247 },
    notes: 'Tournament preparation, injury prevention needed',
    salaryAmount: 300,
    salaryType: 'fixed',
    status: 'confirmed',
    confirmed_doctor: 'doc2',
    created_at: '2026-02-25T10:00:00Z'
  }
];

export const seedApplications = [
  {
    id: 'app1',
    event_id: 'evt1',
    doctor_id: 'doc1',
    doctor_name: 'Dr. Olena Kovalenko',
    message: 'I have extensive experience with football teams and would love to help.',
    proposed_rate: 150,
    status: 'pending',
    created_at: '2026-03-02T12:00:00Z'
  }
];

export const seedEventRequests = [
  {
    id: 'req1',
    doctor_id: 'doc1',
    event_id: 'evt1',
    status: 'Pending',
    created_at: '2026-03-02T12:00:00Z',
    updated_at: '2026-03-02T12:00:00Z',
    note_from_doctor: 'I have extensive experience with football teams and would love to help.',
    note_from_organizer: ''
  }
];

export const seedReviews = [
  {
    id: 'rev1',
    doctor_id: 'doc1',
    client_id: 'client3',
    client_name: 'Taras Kovalchuk',
    event_id: 'evt4',
    rating: 5,
    comment: 'Excellent professional, very attentive to athletes needs.',
    created_at: '2026-03-01T10:00:00Z'
  }
];

export const seedClients = [
  {
    id: 'client1',
    email: 'client1@example.com',
    password: 'password123',
    role: 'client',
    name: 'Bohdan Melnyk',
    city: 'Berlin',
    phone: '+49151234567',
    created_at: '2024-01-10T10:00:00Z'
  }
];