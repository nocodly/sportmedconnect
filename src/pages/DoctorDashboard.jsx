import React, { useEffect, useState, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Search, User, FileText, Briefcase, Activity, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const DoctorDashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    if (!currentUser?.id) return;
    setLoading(true);
    setError(null);
    
    try {
      const { data: appsData, error: appsError } = await supabase
        .from('doctor_applications')
        .select('id, status')
        .eq('doctor_id', currentUser.id);

      if (appsError) throw appsError;
      setApplications(appsData || []);
      
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError('Failed to load dashboard data. Please try again.');
      toast({ title: 'Error', description: 'Failed to fetch dashboard data', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id, toast]);

  useEffect(() => {
    if (currentUser?.id) {
      fetchDashboardData();
    }
  }, [currentUser?.id, fetchDashboardData]);

  const pendingAppsCount = applications.filter(a => a.status === 'pending').length;

  return (
    <>
      <Helmet>
        <title>Provider dashboard · SportMedConnect</title>
      </Helmet>

      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 pb-24 md:pb-10 bg-background">
        <div className="relative overflow-hidden bg-primary rounded-3xl p-6 md:p-10 text-primary-foreground shadow-md">
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex-1 space-y-3 text-center md:text-left">
              <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-white">
                Welcome back, {currentUser?.full_name || 'Doctor'}!
              </h1>
              <p className="text-white/80 text-sm md:text-base font-medium">
                This site is in demo mode and errors may occur. We are working on improving the product.
              </p>
              <p className="text-primary-foreground/90 text-sm md:text-lg max-w-xl">
                Stay updated on your medical coverage requests, applications, and upcoming sports events.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <div className="bg-background/10 backdrop-blur-md border border-background/20 rounded-2xl p-4 text-center min-w-[120px]">
                <div className="text-3xl font-bold">{pendingAppsCount}</div>
                <div className="text-xs font-medium uppercase tracking-wider opacity-80 mt-1">Pending Apps</div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" /> Quick Actions
            </h2>
            <Button 
              variant="outline" 
              onClick={() => navigate('/events')} 
              className="text-sm font-bold border-primary text-primary hover:bg-primary hover:text-primary-foreground shadow-sm transition-colors"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Available Events
            </Button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button onClick={() => navigate('/events')} variant="outline" className="h-auto py-6 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center"><Search className="w-5 h-5 text-primary" /></div>
              <span className="font-bold">Browse Events</span>
            </Button>
            <Button onClick={() => navigate('/doctor/edit-profile')} variant="outline" className="h-auto py-6 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center"><User className="w-5 h-5 text-primary" /></div>
              <span className="font-bold">Update Profile</span>
            </Button>
            <Button onClick={() => navigate('/my-applications')} variant="outline" className="h-auto py-6 flex flex-col items-center justify-center gap-3 relative">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center"><FileText className="w-5 h-5 text-primary" /></div>
              <span className="font-bold">My Applications</span>
              {pendingAppsCount > 0 && <span className="absolute top-4 right-4 w-3 h-3 bg-primary rounded-full animate-pulse"></span>}
            </Button>
            <Button onClick={() => navigate('/orders')} variant="outline" className="h-auto py-6 flex flex-col items-center justify-center gap-3 relative">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center"><Briefcase className="w-5 h-5 text-primary" /></div>
              <span className="font-bold">My Assignments</span>
            </Button>
          </div>
          
          {error && (
            <div className="mt-8 text-center py-8 bg-destructive/10 rounded-lg border border-destructive/20">
              <p className="text-destructive font-medium">{error}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default DoctorDashboard;