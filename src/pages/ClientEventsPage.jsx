import React from 'react';
import { Navigate } from 'react-router-dom';

const ClientEventsPage = () => {
  // Redirect to the active My Events page to prevent routing errors and duplicate files
  return <Navigate to="/my-events" replace />;
};

export default ClientEventsPage;