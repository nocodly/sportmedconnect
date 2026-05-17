import React, { createContext, useState, useEffect } from 'react';

export const LanguageContext = createContext();

const translations = {
  en: {
    // Common
    login: 'Sign in',
    signup: 'Sign up',
    logout: 'Sign out',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    name: 'Name',
    save: 'Save',
    cancel: 'Cancel',
    submit: 'Submit',
    edit: 'Edit',
    delete: 'Delete',
    search: 'Search',
    filter: 'Filter',
    
    // Roles
    doctor: 'Provider',
    client: 'Organizer',
    selectRole: 'Choose your role',
    
    // Navigation
    profile: 'My profile',
    map: 'Browse events',
    orders: 'My applications',
    createEvent: 'Create event',
    myEvents: 'My events',
    doctorsDirectory: 'Providers',
    
    // Home/Client Profile
    helloUser: 'Hello, {name}',
    whatEventToday: 'What event do you want to create today?',
    findDoctorDesc: 'Find a certified sports doctor for your event in minutes.',
    
    // City system
    yourCity: 'Your City',
    city: 'City',
    cityLabel: 'City',
    selectYourCity: 'Select your city',
    selectCity: 'Select city',
    addressVenue: 'Address / Venue',
    addressPlaceholder: 'Stadium name, street, or venue details',
    errSelectCity: 'Please select a city',
    errEnterAddress: 'Please enter an address or venue name',
    errCityRequired: 'City is required',
    noEventsInCity: 'No events available in this city yet. Try another city.',
    cityUpdated: 'City updated',
    locationTitle: 'Location',
    allCities: 'All cities',
    
    // Doctor
    speciality: 'Speciality',
    sports: 'Sports',
    bio: 'Bio',
    hourlyRate: 'Hourly Rate',
    certificates: 'Certificates',
    rating: 'Rating',
    iCanAttend: 'I Can Attend',
    arrived: 'Arrived',
    completed: 'Completed',

    // New Specialties
    traumatologist: 'Traumatologist',
    rehabilitation_specialist: 'Rehabilitation Specialist',
    sports_pharmacologist: 'Anti-doping Consultant',
    biomechanics_specialist: 'Biomechanics Specialist',
    cardiologist_sports: 'Sports Cardiologist',
    
    // Sent Requests
    nearbyEvents: 'Nearby Events',
    sentRequests: 'Sent Requests',
    eventsNearYou: 'Events near you',
    allEvents: 'All events',
    eventsInCity: 'Events in {city}',
    noRequestsTitle: "You haven't sent any requests yet",
    noRequestsDesc: "Browse nearby events and tap 'I Can Attend' to send a request.",
    browseEvents: 'Browse events',
    cancelRequest: 'Cancel request',
    keepRequest: 'Keep request',
    requestCancelled: 'Request cancelled',
    requestAlreadySent: 'You already sent a request for this event.',
    requestSentSuccess: 'Request sent successfully',
    requestSent: 'Request sent!',
    attendingEvent: "You're attending this event",
    requestRejected: 'Request was rejected',
    onReview: 'On review',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelledStatus: 'Cancelled',
    
    // Event Request Modal
    respondToEvent: 'Respond to Event',
    yourHourlyRateOptional: 'Your hourly rate (optional)',
    eventOfferedRate: 'Event offered rate',
    messageOptional: 'Message (optional)',
    introduceYourself: 'Introduce yourself or add relevant experience for this event...',
    doctorsApplied: 'doctors applied',
    noDoctorsAppliedYet: 'No doctors applied yet',
    proposedRate: 'Proposed rate',
    acceptsOfferedRate: 'Accepts offered rate',
    messageLabel: 'Message',
    approve: 'Approve',
    reject: 'Reject',
    
    // Client
    createNewEvent: 'Create New Event',
    editEvent: 'Edit Event',
    eventDetails: 'Event Details',
    participants: 'Participants',
    address: 'Address',
    notes: 'Notes',
    publishEvent: 'Publish Event',
    updateEvent: 'Update Event',
    viewApplicants: 'View Applicants',
    activeTabs: 'Active',
    pastTabs: 'Past',
    cancelConfirmTitle: 'Cancel this event?',
    cancelConfirmDesc: 'This action cannot be undone.',
    keepEvent: 'Keep Event',
    cancelEvent: 'Cancel Event',
    
    // Event Fields
    sportType: 'Sport Type',
    salaryAmount: 'Salary Amount ($)',
    salaryType: 'Salary Type',
    fixed: 'Fixed',
    perHour: 'Per Hour',
    eventDate: 'Event Date',
    eventTime: 'Event Time',
    fullAddress: 'Full Address',
    organizerName: 'Organizer Name',
    organizerRating: 'Organizer Rating',
    urgencyLevel: 'Urgency Level',
    normal: 'Normal',
    urgent: 'Urgent',
    participantsCount: 'Participants Count',

    // Filters and Sorting
    filters: 'Filters',
    clearFilters: 'Clear Filters',
    minSalary: 'Min Salary ($)',
    urgentOnly: 'Urgent Only',
    sortBy: 'Sort By',
    highestPay: 'Highest Pay',
    soonestEvent: 'Soonest Event',
    closestEvent: 'Closest Event',
    mostParticipants: 'Most Participants',
    
    // Event statuses
    draft: 'Draft',
    open: 'Open',
    confirmed: 'Confirmed',
    completedStatus: 'Completed',
    cancelled: 'Cancelled',
    
    // Reviews
    leaveReview: 'Leave a Review',
    yourReview: 'Your Review',
    reviews: 'Reviews',
    
    // Messages
    welcomeMessage: 'Welcome to SportMedConnect',
    noDoctorsFound: 'No doctors found',
    noEventsFound: 'No events found',
    loginRequired: 'Please log in to continue',
    eventPublished: 'Event published!',
    eventUpdated: 'Event updated!',
    eventCancelled: 'Event cancelled',
  },
  ua: {
    // Common
    login: 'Вхід',
    signup: 'Реєстрація',
    logout: 'Вихід',
    email: 'Електронна пошта',
    password: 'Пароль',
    confirmPassword: 'Підтвердіть пароль',
    name: "Ім'я",
    save: 'Зберегти',
    cancel: 'Скасувати',
    submit: 'Надіслати',
    edit: 'Редагувати',
    delete: 'Видалити',
    search: 'Пошук',
    filter: 'Фільтр',
    
    // Roles
    doctor: 'Лікар',
    client: 'Клієнт',
    selectRole: 'Оберіть вашу роль',
    
    // Navigation
    profile: 'Профіль',
    map: 'Знайти події',
    orders: 'Мої замовлення',
    createEvent: 'Створити подію',
    myEvents: 'Мої події',
    doctorsDirectory: 'Каталог лікарів',
    
    // Home/Client Profile
    helloUser: 'Привіт, {name}',
    whatEventToday: 'Яку подію ви хочете створити сьогодні?',
    findDoctorDesc: 'Знайдіть сертифікованого спортивного лікаря для вашої події за лічені хвилини.',
    
    // City system
    yourCity: 'Ваше місто',
    city: 'Місто',
    cityLabel: 'Місто',
    selectYourCity: 'Оберіть ваше місто',
    selectCity: 'Оберіть місто',
    addressVenue: 'Адреса / Місце',
    addressPlaceholder: 'Назва стадіону, вулиця або деталі місця',
    errSelectCity: 'Будь ласка, оберіть місто',
    errEnterAddress: 'Будь ласка, введіть адресу або назву місця',
    errCityRequired: 'Місто є обов\'язковим',
    noEventsInCity: 'У цьому місті поки немає подій. Спробуйте інше місто.',
    cityUpdated: 'Місто оновлено',
    locationTitle: 'Локація',
    allCities: 'Всі міста',
    
    // Doctor
    speciality: 'Спеціальність',
    sports: 'Види спорту',
    bio: 'Про себе',
    hourlyRate: 'Ставка за годину',
    certificates: 'Сертифікати',
    rating: 'Рейтинг',
    iCanAttend: 'Я можу бути',
    arrived: 'Прибув',
    completed: 'Завершено',

    // New Specialties
    traumatologist: 'Травматолог',
    rehabilitation_specialist: 'Спеціаліст з реабілітації',
    sports_pharmacologist: 'Консультант з антидопінгу',
    biomechanics_specialist: 'Спеціаліст з біомеханіки',
    cardiologist_sports: 'Спортивний кардіолог',
    
    // Sent Requests
    nearbyEvents: 'Події поруч',
    sentRequests: 'Надіслані заявки',
    eventsNearYou: 'Події поруч з вами',
    allEvents: 'Всі події',
    eventsInCity: 'Події у {city}',
    noRequestsTitle: "Ви ще не надіслали жодної заявки",
    noRequestsDesc: "Переглядайте події поруч та натискайте 'Я можу бути', щоб надіслати заявку.",
    browseEvents: 'Переглянути події',
    cancelRequest: 'Скасувати заявку',
    keepRequest: 'Залишити заявку',
    requestCancelled: 'Заявку скасовано',
    requestAlreadySent: 'Ви вже надіслали заявку на цю подію.',
    requestSentSuccess: 'Заявку успішно надіслано',
    requestSent: 'Заявку надіслано!',
    attendingEvent: "Ви берете участь у цій події",
    requestRejected: 'Заявку було відхилено',
    onReview: 'На розгляді',
    approved: 'Схвалено',
    rejected: 'Відхилено',
    cancelledStatus: 'Скасовано',
    
    // Event Request Modal
    respondToEvent: 'Відгукнутись на подію',
    yourHourlyRateOptional: 'Ваша ставка (необов\'язково)',
    eventOfferedRate: 'Запропонована ставка',
    messageOptional: 'Повідомлення (необов\'язково)',
    introduceYourself: 'Представтеся або додайте релевантний досвід...',
    doctorsApplied: 'лікарів подали заявку',
    noDoctorsAppliedYet: 'Ще немає заявок',
    proposedRate: 'Запропонована ставка',
    acceptsOfferedRate: 'Погоджується на ставку',
    messageLabel: 'Повідомлення',
    approve: 'Схвалити',
    reject: 'Відхилити',
    
    // Client
    createNewEvent: 'Створити нову подію',
    editEvent: 'Редагувати подію',
    eventDetails: 'Деталі події',
    participants: 'Учасники',
    address: 'Адреса',
    notes: 'Примітки',
    publishEvent: 'Опублікувати подію',
    updateEvent: 'Оновити подію',
    viewApplicants: 'Переглянути заявки',
    activeTabs: 'Активні',
    pastTabs: 'Минулі',
    cancelConfirmTitle: 'Скасувати цю подію?',
    cancelConfirmDesc: 'Цю дію неможливо скасувати.',
    keepEvent: 'Залишити подію',
    cancelEvent: 'Скасувати подію',

    // Event Fields
    sportType: 'Вид Спорту',
    salaryAmount: 'Сума Оплати ($)',
    salaryType: 'Тип Оплати',
    fixed: 'Фіксована',
    perHour: 'За Годину',
    eventDate: 'Дата Події',
    eventTime: 'Час Події',
    fullAddress: 'Повна Адреса',
    organizerName: 'Ім\'я Організатора',
    organizerRating: 'Рейтинг Організатора',
    urgencyLevel: 'Рівень Терміновості',
    normal: 'Звичайний',
    urgent: 'Терміновий',
    participantsCount: 'Кількість Учасників',

    // Filters and Sorting
    filters: 'Фільтри',
    clearFilters: 'Очистити Фільтри',
    minSalary: 'Мін. Оплата ($)',
    urgentOnly: 'Лише Термінові',
    sortBy: 'Сортувати За',
    highestPay: 'Найвища Оплата',
    soonestEvent: 'Найближча Подія',
    closestEvent: 'Найближче до Мене',
    mostParticipants: 'Найбільше Учасників',
    
    // Event statuses
    draft: 'Чернетка',
    open: 'Відкрита',
    confirmed: 'Підтверджена',
    completedStatus: 'Завершена',
    cancelled: 'Скасована',
    
    // Reviews
    leaveReview: 'Залишити відгук',
    yourReview: 'Ваш відгук',
    reviews: 'Відгуки',
    
    // Messages
    welcomeMessage: 'Ласкаво просимо на платформу MedSport',
    noDoctorsFound: 'Лікарів не знайдено',
    noEventsFound: 'Подій не знайдено',
    loginRequired: 'Будь ласка, увійдіть для продовження',
    eventPublished: 'Подію опубліковано!',
    eventUpdated: 'Подію оновлено!',
    eventCancelled: 'Подію скасовано',
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    const savedLanguage = localStorage.getItem('language') || 'en';
    setLanguage(savedLanguage);
  }, []);

  const toggleLanguage = () => {
    const newLanguage = language === 'en' ? 'ua' : 'en';
    setLanguage(newLanguage);
    localStorage.setItem('language', newLanguage);
  };

  const t = (key, params = {}) => {
    let text = translations[language][key] || key;
    Object.keys(params).forEach(p => {
      text = text.replace(`{${p}}`, params[p]);
    });
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};