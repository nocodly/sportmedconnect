import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Search, Calendar, CheckCircle, Clock } from 'lucide-react';

const DoctorDashboardHeader = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="bg-blue-600 rounded-2xl p-6 md:p-10 text-white shadow-lg mb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-4">
          <h1 className="text-3xl md:text-4xl font-bold">
            Welcome, Dr. {currentUser?.full_name?.split(' ')[0] || 'Doctor'}!
          </h1>
          <p className="text-blue-100 text-lg max-w-xl">
            Find sports events in your area looking for medical support and manage your assignments.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button 
              onClick={() => navigate('/events')} 
              className="bg-white text-blue-600 hover:bg-blue-50 font-bold px-6"
            >
              <Search className="w-4 h-4 mr-2" /> Browse events
            </Button>
            <Button 
              variant="outline" 
              onClick={() => navigate('/orders')}
              className="border-white/20 text-white hover:bg-blue-500 font-bold bg-white/10"
            >
              <Calendar className="w-4 h-4 mr-2" /> My Assignments
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/10 p-4 rounded-xl border border-white/20">
            <div className="flex items-center gap-3 mb-1">
              <CheckCircle className="w-5 h-5 text-blue-200" />
              <span className="text-2xl font-bold">{currentUser?.completed_jobs || 0}</span>
            </div>
            <p className="text-blue-100 text-sm font-medium">Completed Jobs</p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/20">
            <div className="flex items-center gap-3 mb-1">
              <Clock className="w-5 h-5 text-blue-200" />
              <span className="text-2xl font-bold">{currentUser?.pending_apps || 0}</span>
            </div>
            <p className="text-blue-100 text-sm font-medium">Pending Apps</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboardHeader;