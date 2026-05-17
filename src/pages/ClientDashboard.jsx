import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, MapPin, Calendar, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ClientDashboardHeader from '@/components/ClientDashboardHeader';
import { useResponseCounter } from '@/hooks/useResponseCounter';

const ClientDashboard = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { getResponseCount } = useResponseCounter();
  
  const [activeEvents, setActiveEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [applications, setApplications] = useState({ pending: 0, accepted: 0, rejected: 0 });
  const [eventResponses, setEventResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (currentUser?.id) {
      fetchDashboardData();
    }
  }, [currentUser]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('id, sport_type, city, event_date, date_from, status, creator_id')
        .eq('creator_id', currentUser.id);

      if (eventsError) throw eventsError;

      const today = new Date().toISOString().split('T')[0];
      const active = [];
      const past = [];

      if (eventsData) {
        eventsData.forEach(ev => {
          const evDate = ev.event_date || ev.date_from;
          if (evDate > today) {
            active.push(ev);
          } else {
            past.push(ev);
          }
        });

        active.sort((a, b) => new Date(a.event_date || a.date_from) - new Date(b.event_date || b.date_from));
        past.sort((a, b) => new Date(b.event_date || b.date_from) - new Date(a.event_date || a.date_from));
      }

      setActiveEvents(active);
      setPastEvents(past);

      if (eventsData && eventsData.length > 0) {
        const counts = {};
        for (const ev of eventsData) {
          counts[ev.id] = await getResponseCount(ev.id);
        }
        setEventResponses(counts);

        const eventIds = eventsData.map(e => e.id);
        const { data: appsData, error: appsError } = await supabase
          .from('doctor_applications')
          .select('status')
          .in('event_id', eventIds);

        if (appsError) throw appsError;

        if (appsData) {
          const appCounts = appsData.reduce((acc, app) => {
            if (app.status === 'pending') acc.pending++;
            if (app.status === 'accepted') acc.accepted++;
            if (app.status === 'rejected') acc.rejected++;
            return acc;
          }, { pending: 0, accepted: 0, rejected: 0 });
          setApplications(appCounts);
        }
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderEventList = (eventsList, title, emptyMessage, emptyAction) => {
    if (loading) {
      return <p className="text-sm text-muted-foreground font-medium">Loading events...</p>;
    }
    if (error) {
      return <p className="text-sm text-foreground font-medium">{error}</p>;
    }
    if (eventsList.length === 0) {
      return (
        <div className="text-center py-6">
          <p className="text-muted-foreground text-sm font-medium mb-4">{emptyMessage}</p>
          {emptyAction && (
            <Button variant="outline" onClick={() => navigate('/create-event')} className="text-foreground border-border hover:bg-secondary min-h-[44px]">
              Create event
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {eventsList.slice(0, 3).map(ev => (
          <div key={ev.id} className="border-b border-border last:border-0 pb-4 last:pb-0 group">
            <div className="flex justify-between items-start mb-2 flex-wrap gap-2">
              <h4 className="font-bold text-foreground truncate group-hover:text-primary transition-colors cursor-pointer w-full sm:w-auto" onClick={() => navigate(`/my-events`)}>
                {ev.sport_type}
              </h4>
              {eventResponses[ev.id] > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-bold bg-secondary text-secondary-foreground px-2 py-0.5 rounded border border-border shrink-0">
                  <MessageSquare className="w-3 h-3" /> {eventResponses[ev.id]} Responses
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground font-medium">
              <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {ev.city}</span>
              <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {ev.event_date || ev.date_from}</span>
              <span className={`px-2 py-0.5 rounded-md font-bold capitalize bg-secondary text-secondary-foreground border border-border`}>
                {ev.status}
              </span>
            </div>
          </div>
        ))}
        {eventsList.length > 3 && (
          <Button variant="ghost" className="w-full text-muted-foreground hover:text-foreground font-semibold text-sm h-11 min-h-[44px] mt-2" onClick={() => navigate('/my-events')}>
            View all {eventsList.length} events
          </Button>
        )}
      </div>
    );
  };

  return (
    <>
      <Helmet>
        <title>Organizer dashboard · SportMedConnect</title>
        <meta name="description" content="Manage your events and medical staff applications" />
      </Helmet>

      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 pb-24 md:pb-10 bg-background">
        <ClientDashboardHeader />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Organizer dashboard</h1>
            <p className="text-muted-foreground mt-1 md:mt-2 text-sm md:text-base">Welcome back, {currentUser?.full_name}</p>
          </div>
          <div className="w-full md:w-auto">
            <Button 
              onClick={() => navigate('/create-event')} 
              className="w-full md:w-auto gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-11 px-6 min-h-[44px]"
            >
              <Plus className="w-4 h-4" /> Create New Event
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="border-border shadow-sm rounded-2xl overflow-hidden bg-card">
              <CardHeader className="bg-secondary/50 border-b border-border pb-4 p-4 md:p-6">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-3">
                  My Active Events
                  {!loading && (
                    <span className="bg-primary text-primary-foreground text-xs py-0.5 px-2.5 rounded-full font-bold">
                      {activeEvents.length}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 p-4 md:p-6">
                {renderEventList(activeEvents, 'My Active Events', 'You haven\'t created any active events yet.', true)}
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm rounded-2xl overflow-hidden bg-card">
              <CardHeader className="bg-secondary/50 border-b border-border pb-4 p-4 md:p-6">
                <CardTitle className="text-lg font-bold text-foreground flex items-center gap-3">
                  Past Events
                  {!loading && (
                    <span className="bg-primary text-primary-foreground text-xs py-0.5 px-2.5 rounded-full font-bold">
                      {pastEvents.length}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 p-4 md:p-6">
                {renderEventList(pastEvents, 'Past Events', 'You have no past events.', false)}
              </CardContent>
            </Card>
          </div>
          
          <div className="md:col-span-1">
            <Card className="border-border shadow-sm rounded-2xl overflow-hidden bg-card">
              <CardHeader className="bg-secondary/50 border-b border-border pb-4 p-4 md:p-6">
                <CardTitle className="text-lg font-bold text-foreground">Applications</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 p-4 md:p-6">
                {loading ? (
                  <p className="text-sm text-muted-foreground font-medium">Loading applications...</p>
                ) : error ? (
                  <p className="text-sm text-foreground font-medium">{error}</p>
                ) : (applications.pending === 0 && applications.accepted === 0 && applications.rejected === 0) ? (
                  <p className="text-muted-foreground text-sm font-medium">No applications received yet.</p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center bg-secondary text-secondary-foreground px-4 py-3 rounded-xl font-semibold text-sm border border-border">
                      <span>Pending Review</span>
                      <span className="font-bold bg-background border border-border px-2.5 py-1 rounded-md shadow-sm">{applications.pending}</span>
                    </div>
                    <div className="flex justify-between items-center bg-secondary text-secondary-foreground px-4 py-3 rounded-xl font-semibold text-sm border border-border">
                      <span>Accepted Doctors</span>
                      <span className="font-bold bg-background border border-border px-2.5 py-1 rounded-md shadow-sm">{applications.accepted}</span>
                    </div>
                    <div className="flex justify-between items-center bg-secondary text-secondary-foreground px-4 py-3 rounded-xl font-semibold text-sm border border-border">
                      <span>Declined</span>
                      <span className="font-bold bg-background border border-border px-2.5 py-1 rounded-md shadow-sm">{applications.rejected}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
};

export default ClientDashboard;