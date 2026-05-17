import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }

        if (session) {
          // Check user role to determine where to redirect
          const { data: userProfile } = await supabase
            .from('users')
            .select('role')
            .eq('id', session.user.id)
            .single();

          toast({
            title: 'Authentication Successful',
            description: 'You have been successfully logged in.',
          });

          if (userProfile?.role === 'doctor') {
            navigate('/dashboard', { replace: true });
          } else {
            navigate('/', { replace: true });
          }
        } else {
          navigate('/login', { replace: true });
        }
      } catch (error) {
        console.error('Error during auth callback:', error);
        toast({
          title: 'Authentication Error',
          description: error.message || 'Failed to complete authentication process.',
          variant: 'destructive',
        });
        navigate('/login', { replace: true });
      }
    };

    handleAuthCallback();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Completing Authentication...</h2>
      <p className="text-gray-500 dark:text-gray-400 mt-2 text-center max-w-sm">
        Please wait while we securely log you in and redirect you to your dashboard.
      </p>
    </div>
  );
};

export default AuthCallback;