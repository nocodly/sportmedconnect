import React, { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, BrowserRouter as Router, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { RoleProvider, useRole } from '@/contexts/RoleContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { EventModalProvider } from '@/contexts/EventModalContext';
import ScrollToTop from '@/components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import AuthGuard from '@/components/AuthGuard';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import MobileNavigation from '@/components/MobileNavigation';
import { Toaster } from '@/components/ui/toaster';
import { useAuth } from '@/hooks/useAuth';
import DatabaseStatusIndicator from '@/components/DatabaseStatusIndicator';
import { dbMonitor } from '@/services/databaseMonitor';

import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';

const UnifiedSignupPage = lazy(() => import('@/pages/UnifiedSignupPage'));
const AuthCallback = lazy(() => import('@/pages/AuthCallback'));
const DoctorProfilePage = lazy(() => import('@/pages/DoctorProfilePage'));
const DoctorEditProfilePage = lazy(() => import('@/pages/DoctorEditProfilePage'));
const ClientProfilePage = lazy(() => import('@/pages/ClientProfilePage'));
const DoctorEventsPage = lazy(() => import('@/pages/DoctorEventsPage'));
const MyApplicationsPage = lazy(() => import('@/pages/MyApplicationsPage'));
const CreateEventPage = lazy(() => import('@/pages/CreateEventPage'));
const ClientMyEventsPage = lazy(() => import('@/pages/ClientMyEventsPage'));
const ClientDoctorsDirectoryPage = lazy(() => import('@/pages/ClientDoctorsDirectoryPage'));
const EventEditPage = lazy(() => import('@/pages/EventEditPage'));
const EventDetailsPage = lazy(() => import('@/pages/EventDetailsPage'));
const ChatPage = lazy(() => import('@/pages/ChatPage'));
const DatabaseStatusPage = lazy(() => import('@/pages/DatabaseStatusPage'));
const EmailTestPage = lazy(() => import('@/pages/EmailTestPage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
  </div>
);

const RoleRoute = ({ children, allowedRole }) => {
  const { currentRole } = useRole();
  const { isLoading } = useAuth();
  
  if (isLoading || !currentRole) return <PageLoader />;
  if (currentRole !== allowedRole) return <Navigate to="/dashboard" replace />;
  return children;
};

const ProfileRedirect = () => {
  const { currentRole } = useRole();
  const { isLoading } = useAuth();
  if (isLoading || !currentRole) return <PageLoader />;
  if (currentRole === 'doctor') return <Navigate to="/doctor-profile" replace />;
  if (currentRole === 'client') return <Navigate to="/client-profile" replace />;
  return <Navigate to="/dashboard" replace />;
};

const AppContent = () => {
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    dbMonitor.startMonitoring();
    return () => dbMonitor.stopMonitoring();
  }, []);

  if (isLoading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-white relative">
      <DatabaseStatusIndicator />
      
      {isAuthenticated && <Header />}
      <div className="flex flex-1 w-full relative">
        {isAuthenticated && <Sidebar />}
        <main className={`flex-1 w-full overflow-x-hidden ${!isAuthenticated ? 'min-h-screen' : ''}`}>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={isAuthenticated ? <DashboardPage /> : <HomePage />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/signup" element={<AuthGuard requireGuest><UnifiedSignupPage /></AuthGuard>} />
              <Route path="/login" element={<AuthGuard requireGuest><LoginPage /></AuthGuard>} />

              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/dashboard/chats" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
              <Route path="/dashboard/chats/:conversationId" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
              
              <Route path="/database-status" element={<ProtectedRoute><DatabaseStatusPage /></ProtectedRoute>} />
              
              {/* Admin/Diagnostic Routes */}
              <Route path="/email-test" element={<ProtectedRoute><EmailTestPage /></ProtectedRoute>} />

              <Route path="/profile" element={<ProtectedRoute><ProfileRedirect /></ProtectedRoute>} />
              <Route path="/client-profile" element={<ProtectedRoute><RoleRoute allowedRole="client"><ClientProfilePage /></RoleRoute></ProtectedRoute>} />
              <Route path="/doctor-profile" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><DoctorProfilePage /></RoleRoute></ProtectedRoute>} />
              <Route path="/doctor-profile/:id" element={<ProtectedRoute><DoctorProfilePage /></ProtectedRoute>} />
              
              <Route path="/doctor/edit-profile" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><DoctorEditProfilePage /></RoleRoute></ProtectedRoute>} />

              <Route path="/create-event" element={<ProtectedRoute><RoleRoute allowedRole="client"><CreateEventPage /></RoleRoute></ProtectedRoute>} />
              <Route path="/my-events" element={<ProtectedRoute><RoleRoute allowedRole="client"><ClientMyEventsPage /></RoleRoute></ProtectedRoute>} />
              
              <Route path="/my-offers" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><MyApplicationsPage /></RoleRoute></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><MyApplicationsPage /></RoleRoute></ProtectedRoute>} />
              <Route path="/my-applications" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><MyApplicationsPage /></RoleRoute></ProtectedRoute>} />
              <Route path="/events" element={<ProtectedRoute><RoleRoute allowedRole="doctor"><DoctorEventsPage /></RoleRoute></ProtectedRoute>} />
              
              <Route path="/doctors" element={<ProtectedRoute><RoleRoute allowedRole="client"><ClientDoctorsDirectoryPage /></RoleRoute></ProtectedRoute>} />
              <Route path="/event-edit/:id" element={<ProtectedRoute><RoleRoute allowedRole="client"><EventEditPage /></RoleRoute></ProtectedRoute>} />
              
              <Route path="/event/:eventId" element={<ProtectedRoute><EventDetailsPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      {isAuthenticated && <MobileNavigation />}
      <Toaster />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <RoleProvider>
          <LanguageProvider>
            <EventModalProvider>
              <ScrollToTop />
              <AppContent />
            </EventModalProvider>
          </LanguageProvider>
        </RoleProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;