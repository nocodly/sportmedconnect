import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

const DoctorMapPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'open');
    if (!error && data) setEvents(data);
    setLoading(false);
  };

  const handleApply = async (event) => {
    if (!currentUser) return;
    try {
      // Check duplicate
      const { data: existing } = await supabase
        .from('doctor_applications')
        .select('*')
        .eq('event_id', event.id)
        .eq('doctor_id', currentUser.id)
        .single();
        
      if (existing) {
        toast({ title: 'Warning', description: 'Already applied to this event', variant: 'destructive' });
        return;
      }

      const { error } = await supabase.from('doctor_applications').insert([{
        event_id: event.id,
        doctor_id: currentUser.id,
        proposed_hourly_rate_usd: event.offered_hourly_rate_usd,
        status: 'pending'
      }]);

      if (error) throw error;

      await supabase.from('notifications').insert([{
        recipient_user_id: event.creator_id,
        type: 'new_application',
        title: 'New Application',
        message: `${currentUser.full_name} applied to your event`,
        related_event_id: event.id
      }]);

      toast({ title: 'Success', description: 'Application sent successfully' });
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  if (loading) return <div className="p-8">Loading events...</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Open Events</h1>
      <div className="space-y-4">
        {events.map(ev => (
          <div key={ev.id} className="p-4 border rounded shadow-sm flex justify-between items-center bg-white">
            <div>
              <h3 className="font-bold">{ev.sport_type} in {ev.city}</h3>
              <p className="text-sm text-gray-500">{ev.event_date} at {ev.event_time} | ${ev.offered_hourly_rate_usd}/hr</p>
            </div>
            <Button onClick={() => handleApply(ev)}>Apply</Button>
          </div>
        ))}
        {events.length === 0 && <p>No open events found.</p>}
      </div>
    </div>
  );
};

export default DoctorMapPage;