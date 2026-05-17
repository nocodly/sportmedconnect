import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Mail, MapPin } from 'lucide-react';

const ClientDashboardHeader = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (currentUser?.id) {
      fetchProfile();
    }
  }, [currentUser]);

  const fetchProfile = async () => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', currentUser.id)
      .single();
    if (data) setProfile(data);
  };

  return (
    <div className="mb-8 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-slate-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-3 text-center md:text-left">
          <h2 className="text-2xl md:text-3xl font-black text-white">Find a Doctor for Your Sports Event</h2>
          <p className="text-white font-medium max-w-xl">
            Create an event and receive applications from qualified sports doctors.
          </p>
          <p className="text-slate-300 text-sm font-medium max-w-xl">
            This site is in demo mode and errors may occur. We are working on improving the product.
          </p>
        </div>
        <Button 
          onClick={() => navigate('/create-event')} 
          className="bg-white hover:bg-blue-50 text-blue-600 font-bold h-12 px-8 rounded-xl shrink-0 shadow-lg shadow-black/20"
        >
          <Plus className="w-5 h-5 mr-2" /> Create event
        </Button>
      </div>

      {/* Account Info Card */}
      {profile && (
        <Card className="border-slate-200 shadow-sm overflow-hidden rounded-2xl bg-white">
          <CardContent className="p-6">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Organizer Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-slate-500 font-semibold mb-1">Full Name / Organization</p>
                <p className="font-bold text-slate-900">{profile.full_name}</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold mb-1">Email</p>
                  <p className="font-bold text-slate-900">{profile.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-slate-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold mb-1">City</p>
                  <p className="font-bold text-slate-900">{profile.city || 'Not set'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ClientDashboardHeader;