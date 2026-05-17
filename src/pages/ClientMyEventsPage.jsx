import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Calendar, MapPin, Users, DollarSign, Activity, RefreshCw } from 'lucide-react';
import ApplicantsModal from '@/components/ApplicantsModal';

const normalizeApplicationStatus = (status) => {
  if (status === 'accepted' || status === 'rejected') {
    return status;
  }
  return 'pending';
};

const normalizeEventStatus = (status) => {
  const value = String(status || '').toLowerCase();

  if (
    value === 'doctor_selected' ||
    value.includes('selected') ||
    value.includes('обрано')
  ) {
    return 'doctor_selected';
  }

  if (
    value === 'application_sent' ||
    value.includes('sent') ||
    value.includes('відправ')
  ) {
    return 'application_sent';
  }

  return value || 'draft';
};

const ClientMyEventsPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      fetchMyEvents();

      const subOffers = supabase.channel('my_events_offers_channel')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'job_offers',
          filter: `organizer_id=eq.${currentUser.id}`
        }, () => {
          fetchMyEvents();
        }).subscribe();

      const subApps = supabase.channel('my_events_apps_channel')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'doctor_applications'
        }, () => {
          fetchMyEvents();
        }).subscribe();

      const subEvents = supabase.channel('my_events_status_channel')
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `creator_id=eq.${currentUser.id}`
        }, () => {
          fetchMyEvents();
        }).subscribe();

      return () => {
        supabase.removeChannel(subOffers);
        supabase.removeChannel(subApps);
        supabase.removeChannel(subEvents);
      };
    }
  }, [currentUser]);

  const fetchMyEvents = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`
          *,
          doctor_applications(id, status, doctor_id)
        `)
        .eq('creator_id', currentUser.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (err) {
      console.error('[ClientMyEventsPage] Error fetching events:', err);
      toast({ title: 'Error', description: 'Failed to load events.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChanged = () => {
    fetchMyEvents();
  };

  const getStatusBadgeClass = (status) => {
    const normalizedStatus = normalizeEventStatus(status);

    switch (normalizedStatus) {
      case 'doctor_selected':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'application_sent':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'open':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      default:
        return 'bg-gray-50 text-gray-500 border-gray-200';
    }
  };

  const getStatusLabel = (status) => {
    const normalizedStatus = normalizeEventStatus(status);

    switch (normalizedStatus) {
      case 'doctor_selected':
        return 'DOCTOR SELECTED';
      case 'application_sent':
        return 'APPLICATION SENT';
      case 'open':
        return 'OPEN';
      default:
        return normalizedStatus.toUpperCase() || 'DRAFT';
    }
  };

  return (
    <>
      <Helmet><title>My events · SportMedConnect</title></Helmet>
      <div className="min-h-screen bg-gray-50/50 p-4 md:p-8 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3 text-gray-900">
              <Activity className="text-gray-700" /> My events
            </h1>
            <div className="flex gap-2 md:gap-3 w-full sm:w-auto flex-wrap">
              <Button variant="outline" onClick={fetchMyEvents} disabled={loading} className="flex-1 sm:flex-none min-h-[44px] text-gray-700 border-gray-300">
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
              <Button onClick={() => navigate('/create-event')} className="flex-1 sm:flex-none min-h-[44px] bg-gray-800 text-white hover:bg-gray-900 shadow-sm">
                Create event
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-2xl p-6 h-[250px] animate-pulse"></div>
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm px-4">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg md:text-xl font-bold text-gray-700 mb-2">No events created yet</h3>
              <p className="text-gray-500 mb-6 text-sm md:text-base">Create your first event to start finding medical service providers.</p>
              <Button onClick={() => navigate('/create-event')} className="bg-gray-800 text-white min-h-[44px]">Create event</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
              {events.map((ev) => {
                const apps = ev.doctor_applications || [];
                const normalizedApps = apps.map((app) => ({
                  ...app,
                  status: ev.confirmed_doctor_id && app.doctor_id === ev.confirmed_doctor_id
                    ? 'accepted'
                    : normalizeApplicationStatus(app.status),
                }));
                const hasSelectedDoctor = Boolean(ev.confirmed_doctor_id) || normalizedApps.some((app) => app.status === 'accepted');
                const stats = {
                  total: normalizedApps.length,
                  pending: normalizedApps.filter((app) => app.status === 'pending').length,
                  accepted: normalizedApps.filter((app) => app.status === 'accepted').length,
                  rejected: normalizedApps.filter((app) => app.status === 'rejected').length,
                };

                return (
                  <div key={ev.id} className="bg-white border border-gray-200 rounded-2xl p-4 md:p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4 gap-2 flex-wrap">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-lg md:text-xl text-gray-900 truncate">{ev.sport_type}</h3>
                        <p className="text-xs md:text-sm text-gray-500 line-clamp-1">{ev.location_name}</p>
                      </div>
                      <span className={`text-[10px] md:text-xs font-bold px-2 md:px-3 py-1 rounded-full uppercase tracking-wider border shrink-0 ${hasSelectedDoctor ? 'bg-green-100 text-green-700 border-green-200' : getStatusBadgeClass(ev.status)}`}>
                        {hasSelectedDoctor ? 'DOCTOR SELECTED' : getStatusLabel(ev.status)}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs md:text-sm text-gray-600 mb-4 md:mb-6 bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-500 shrink-0" /> <span className="truncate">{ev.date_from || ev.event_date} {ev.time_from && `at ${ev.time_from}`}</span></div>
                      <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-500 shrink-0" /> <span className="truncate">{ev.city}, {ev.country}</span></div>
                      <div className="flex items-center gap-2 font-bold text-gray-800"><DollarSign className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-500 shrink-0" /> {ev.offered_hourly_rate_usd}/hr</div>
                    </div>

                    <div className="mb-4 md:mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-wider">Applicant Activity</h4>
                        <span className="text-[10px] md:text-xs font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">
                          {stats.total} Total
                        </span>
                      </div>
                      <div className="flex gap-2 text-xs md:text-sm flex-wrap sm:flex-nowrap">
                        <div className="bg-gray-50 border border-gray-200 text-gray-700 px-2 md:px-3 py-2 rounded-lg flex-1 text-center min-w-[30%]">
                          <div className="text-base md:text-lg font-bold">{stats.pending}</div>
                          <div className="text-[9px] md:text-[10px] uppercase">Pending</div>
                        </div>
                        <div className="bg-gray-50 border border-gray-200 text-gray-700 px-2 md:px-3 py-2 rounded-lg flex-1 text-center min-w-[30%]">
                          <div className="text-base md:text-lg font-bold">{stats.accepted}</div>
                          <div className="text-[9px] md:text-[10px] uppercase">Accepted</div>
                        </div>
                        <div className="bg-gray-50 border border-gray-200 text-gray-700 px-2 md:px-3 py-2 rounded-lg flex-1 text-center min-w-[30%]">
                          <div className="text-base md:text-lg font-bold">{stats.rejected}</div>
                          <div className="text-[9px] md:text-[10px] uppercase">Rejected</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 md:gap-3">
                      <Button variant="outline" className="flex-1 min-h-[44px] text-gray-700 border-gray-200 hover:bg-gray-50" onClick={() => navigate(`/event/${ev.id}`)}>
                        Details
                      </Button>
                      <Button
                        className="flex-1 bg-gray-800 text-white hover:bg-gray-900 shadow-sm min-h-[44px]"
                        onClick={() => { setSelectedEvent(ev); setIsModalOpen(true); }}
                      >
                        <Users className="w-4 h-4 mr-2" />
                        Applicants
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ApplicantsModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          event={selectedEvent}
          onApplicationStatusChanged={handleStatusChanged}
          onEventUpdated={handleStatusChanged}
        />
      </div>
    </>
  );
};

export default ClientMyEventsPage;