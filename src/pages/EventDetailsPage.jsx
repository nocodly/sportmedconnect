import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Helmet } from 'react-helmet';
import { Calendar, MapPin, Clock, Users, DollarSign, Activity, ArrowLeft, Star, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EventMap from '@/components/EventMap';
import StatusBadge from '@/components/StatusBadge';
import SpecialtyBadge from '@/components/SpecialtyBadge';
import { useEventModal } from '@/contexts/EventModalContext';

const EventDetailsPage = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { openModal } = useEventModal();
  
  const [event, setEvent] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setLoading(true);
        const { data: eventDataArray, error: eventError } = await supabase
          .from('events')
          .select('*')
          .eq('id', eventId);

        if (eventError) throw eventError;
        
        if (!eventDataArray || eventDataArray.length === 0) {
          throw new Error('Event not found');
        }
        
        const eventData = eventDataArray[0];
        setEvent(eventData);

        if (eventData?.creator_id) {
          const { data: clientDataArray, error: clientError } = await supabase
            .from('users')
            .select('full_name, average_rating, avatar_url, reviews_count')
            .eq('id', eventData.creator_id);
            
          if (!clientError && clientDataArray && clientDataArray.length > 0) {
            setClient(clientDataArray[0]);
          }
        }
      } catch (err) {
        console.error('Error fetching event:', err);
        setError('Failed to load event details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId]);

  const handleApply = () => {
    if (!currentUser) {
      toast({ title: 'Authentication required', description: 'Please sign in to apply.' });
      return;
    }
    openModal(event);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-gray-800 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 font-medium">Loading event details...</p>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex flex-col items-center justify-center p-4">
        <div className="text-center max-w-md">
          <p className="text-gray-700 font-bold mb-4">{error || 'Event not found'}</p>
          <Button onClick={() => navigate(-1)} variant="outline" className="min-h-[44px]">Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{event.sport_type || 'Event details'} · SportMedConnect</title>
        <meta name="description" content={`Details for ${event.sport_type} event requiring ${event.required_speciality}`} />
      </Helmet>

      <div className="min-h-screen bg-gray-50/50 p-4 md:p-8 pt-16 md:pt-20 pb-24 md:pb-10">
        <div className="max-w-4xl mx-auto space-y-4 md:space-y-6">
          
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)} 
            className="mb-0 md:mb-2 text-gray-500 hover:text-gray-900 font-semibold px-0 h-auto min-h-[44px] py-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to List
          </Button>

          {/* Header Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-4 md:p-10 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 md:gap-6 mb-6">
              <div>
                <div className="flex items-center gap-2 md:gap-3 mb-3 flex-wrap">
                  <h1 className="text-xl md:text-3xl font-black text-gray-900">{event.sport_type || 'Sports Event'}</h1>
                  {event.urgency_level === 'urgent' && (
                    <span className="bg-gray-100 text-gray-700 font-bold uppercase tracking-wider text-[10px] md:text-xs px-2 md:px-3 py-1 rounded-lg border border-gray-200 flex items-center gap-1">
                      🔥 Urgent
                    </span>
                  )}
                  <StatusBadge status={event.status || 'open'} />
                </div>
                <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                  <span className="text-gray-500 font-medium text-sm md:text-base">Required Specialty:</span>
                  <SpecialtyBadge specialty={event.required_speciality} />
                </div>
              </div>
              
              {currentUser?.role === 'doctor' && event.status === 'open' && (
                <div className="shrink-0 w-full md:w-auto">
                  <Button onClick={handleApply} className="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold px-8 h-11 md:h-12 min-h-[44px] shadow-sm rounded-xl transition-all">
                    Apply Now
                  </Button>
                </div>
              )}
            </div>

            {/* Quick Info Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 md:py-6 border-y border-gray-100">
              <div className="flex items-center gap-2 md:gap-3 col-span-2 sm:col-span-1">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider">Date</p>
                  <p className="text-xs md:text-sm font-semibold text-gray-800 truncate">{formatDate(event.date_from || event.event_date)}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 md:gap-3 col-span-2 sm:col-span-1">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider">Time</p>
                  <p className="text-xs md:text-sm font-semibold text-gray-800">{event.time_from || event.event_time || 'TBD'} - {event.time_to || 'TBD'}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 md:gap-3 col-span-1">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider">Rate</p>
                  <p className="text-xs md:text-sm font-black text-gray-800">${event.offered_hourly_rate_usd}/hr</p>
                </div>
              </div>

              <div className="flex items-center gap-2 md:gap-3 col-span-1">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-[10px] md:text-xs text-gray-400 font-bold uppercase tracking-wider">Participants</p>
                  <p className="text-xs md:text-sm font-semibold text-gray-800">{event.participants_count || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="pt-4 md:pt-6">
              <h3 className="text-xs md:text-sm font-bold text-gray-500 uppercase tracking-wider mb-2 md:mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" /> Description
              </h3>
              <p className="text-sm md:text-base text-gray-700 leading-relaxed font-medium bg-gray-50 p-4 md:p-5 rounded-xl border border-gray-100 whitespace-pre-wrap">
                {event.description || 'No additional description provided.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            
            {/* Location Card */}
            <div className="md:col-span-2 bg-white border border-gray-200 rounded-2xl p-4 md:p-8 shadow-sm space-y-4 md:space-y-6">
              <h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 md:w-6 md:h-6 text-gray-700" /> Location Details
              </h2>
              
              <div className="space-y-3 md:space-y-4">
                <div>
                  <p className="text-xs md:text-sm text-gray-500 font-medium">Venue Name</p>
                  <p className="text-gray-800 font-bold text-base md:text-lg">{event.location_name || 'Not specified'}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <p className="text-xs md:text-sm text-gray-500 font-medium">City</p>
                    <p className="text-gray-800 font-bold text-sm md:text-base">{event.city || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-xs md:text-sm text-gray-500 font-medium">Country</p>
                    <p className="text-gray-800 font-bold text-sm md:text-base">{event.country || 'Not specified'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-gray-500 font-medium">Full Address</p>
                  <p className="text-gray-800 font-medium text-sm md:text-base">{event.full_address || 'Not specified'}</p>
                </div>
              </div>

              {event.latitude && event.longitude && (
                <div className="mt-4 pt-4 border-t border-gray-100 rounded-xl overflow-hidden h-[200px] md:h-[300px]">
                  <EventMap events={[event]} doctorLocation={null} />
                </div>
              )}
            </div>

            {/* Client Card */}
            <div className="bg-white border border-gray-200 rounded-2xl p-4 md:p-8 shadow-sm flex flex-col">
              <h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2 mb-4 md:mb-6">
                <Activity className="w-5 h-5 md:w-6 md:h-6 text-gray-700" /> Organizer
              </h2>
              
              <div className="flex-1 flex flex-row md:flex-col items-center text-left md:text-center justify-start md:justify-center gap-4">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden bg-gray-100 border-4 border-gray-50 shadow-sm flex shrink-0">
                  {client?.avatar_url ? (
                    <img src={client.avatar_url} alt={client.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl md:text-2xl text-gray-400 font-black">
                      {(client?.full_name || 'O').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                
                <div>
                  <p className="font-bold text-gray-900 text-base md:text-lg">{client?.full_name || 'Unknown Organizer'}</p>
                  <div className="flex items-center justify-start md:justify-center gap-1 mt-1 text-gray-600">
                    <Star className="w-3.5 h-3.5 md:w-4 md:h-4 text-gray-400 fill-gray-400" />
                    <span className="font-bold text-gray-800 text-sm md:text-base">{client?.average_rating?.toFixed(1) || '4.5'}</span>
                    <span className="text-xs md:text-sm">({client?.reviews_count || 0} reviews)</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </>
  );
};

export default EventDetailsPage;