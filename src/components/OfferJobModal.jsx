import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { X } from 'lucide-react';
import { sendJobOfferEmail } from '@/services/jobOfferService';

const OfferJobModal = ({ isOpen, onClose, doctor, onOfferSent }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [message, setMessage] = useState('You have been offered a job');
  const [loading, setLoading] = useState(false);
  const [fetchingEvents, setFetchingEvents] = useState(true);

  useEffect(() => {
    if (isOpen && currentUser?.id) {
      fetchOpenEvents();
    } else {
      setSelectedEventId('');
      setMessage('You have been offered a job');
    }
  }, [isOpen, currentUser]);

  const fetchOpenEvents = async () => {
    setFetchingEvents(true);
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('creator_id', currentUser.id)
        .eq('status', 'open')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load your events.', variant: 'destructive' });
    } finally {
      setFetchingEvents(false);
    }
  };

  const handleSend = async () => {
    if (!selectedEventId) {
      toast({ title: 'Validation Error', description: 'Please select an event.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        toast({ title: 'Error', description: 'You must be logged in', variant: 'destructive' });
        setLoading(false);
        return;
      }
      
      const selectedEvent = events.find(e => e.id === selectedEventId);
      const doctorId = doctor?.id;
      const eventId = selectedEventId;
      const organizerId = user.id;
      
      const insertPayload = {
        event_id: eventId,
        doctor_id: doctorId,
        organizer_id: organizerId,
        status: 'pending',
        message: message
      };
      
      const { data: insertData, error: insertError } = await supabase
        .from('job_offers')
        .insert([insertPayload])
        .select();

      if (insertError || !insertData || insertData.length === 0) {
        toast({ title: 'Error', description: 'Could not save offer to database', variant: 'destructive' });
        setLoading(false);
        return;
      }
      
      if (doctor.email) {
        try {
          await sendJobOfferEmail(
            doctor.email,
            doctor.full_name || 'Doctor',
            selectedEvent.sport_type,
            `${selectedEvent.location_name} on ${selectedEvent.date_from}`,
            user.user_metadata?.full_name || currentUser?.full_name || 'Organizer',
            message
          );
        } catch (emailErr) {
          console.error('Email send error:', emailErr);
          toast({ title: 'Warning', description: 'Offer saved, but email notification failed.', variant: 'destructive' });
        }
      }

      toast({ title: 'Success', description: 'Offer sent successfully!' });
      
      if (onOfferSent) {
        onOfferSent();
      }
      onClose();
    } catch (error) {
      console.error('Unexpected error during offer creation:', error);
      toast({ title: 'Error', description: error.message || 'An unexpected error occurred.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900">Offer Job to {doctor?.full_name}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <Label className="text-slate-700 font-bold">Select Event *</Label>
            {fetchingEvents ? (
              <div className="text-sm text-slate-500 py-2">Loading your events...</div>
            ) : events.length === 0 ? (
              <div className="text-sm text-slate-500 py-2 border border-slate-200 rounded-lg px-3 bg-slate-50">
                You have no open events.
              </div>
            ) : (
              <select 
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg h-12 px-3 font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="" disabled>Select an event...</option>
                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.sport_type} - {event.date_from}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-slate-700 font-bold">Message (optional)</Label>
            <Textarea 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi, I'd like to invite you..."
              className="bg-white border-slate-200 min-h-[100px] text-slate-900 resize-none"
            />
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={loading} className="text-slate-600 font-semibold">
            Cancel
          </Button>
          <Button 
            onClick={handleSend} 
            disabled={loading || events.length === 0} 
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6"
          >
            {loading ? 'Sending...' : 'Send Offer'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default OfferJobModal;