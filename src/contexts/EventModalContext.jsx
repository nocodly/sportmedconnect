import React, { createContext, useContext, useState } from 'react';
import EventRequestModal from '@/components/EventRequestModal';
import { useAuth } from '@/hooks/useAuth';

export const EventModalContext = createContext({
  openModal: () => {},
  closeModal: () => {}
});

export const EventModalProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const { currentUser } = useAuth();

  const openModal = (event) => {
    setSelectedEvent(event);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setTimeout(() => {
      setSelectedEvent(null);
    }, 300); // Clear after animation finishes
  };

  return (
    <EventModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      {currentUser && (
        <EventRequestModal
          isOpen={isOpen}
          onClose={closeModal}
          event={selectedEvent}
          doctorId={currentUser.id}
        />
      )}
    </EventModalContext.Provider>
  );
};

export const useEventModal = () => useContext(EventModalContext);