import React from 'react';
import { useRole } from '@/contexts/RoleContext';
import { useAuth } from '@/hooks/useAuth';
import DoctorDashboard from './DoctorDashboard';
import ClientDashboard from './ClientDashboard';
import { Navigate } from 'react-router-dom';

const DashboardPage = () => {
  const { currentRole } = useRole();
  const { isLoading, currentUser } = useAuth();
  
  if (isLoading || !currentUser || !currentRole) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  console.log('[DashboardPage] Routing based on role:', currentRole);
  
  if (currentRole === 'doctor') {
    return <DoctorDashboard />;
  }
  
  if (currentRole === 'client') {
    return <ClientDashboard />;
  }
  
  console.error('[DashboardPage] Unrecognized role fallback hit:', currentRole);
  return <Navigate to="/" replace />;
};

export default DashboardPage;