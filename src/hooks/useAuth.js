import { useContext } from 'react';
import { AuthContext } from '@/contexts/AuthContext';

export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  // Optional: Provide warnings or safe fallbacks if connection is dropped
  if (!context.isLoading && !context.isDbConnected) {
    console.warn("useAuth: App is running without a healthy database connection.");
  }

  return context;
};