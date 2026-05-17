import React, { useContext, memo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, MapPin, Clock, Star, Navigation, CheckCircle, AlignLeft } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import SpecialtyBadge from '@/components/SpecialtyBadge';
import { LanguageContext } from '@/contexts/LanguageContext';
import { useEventModal } from '@/contexts/EventModalContext';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
const isDoctorSelectedStatus = (status) => {
  const value = String(status || '').toLowerCase();
  return value === 'doctor_selected' || value.includes('selected') || value.includes('обрано');
};

const isApplicationSentStatus = (status) => {
  const value = String(status || '').toLowerCase();
  return value === 'application_sent' || value.includes('sent') || value.includes('відправ');
};

const ACTIVE_APPLICATION_STATUSES = ['pending', 'Відправлено', 'Р’С–РґРїСЂР°РІР»РµРЅРѕ'];

const EventCard = ({
  event,
  requestStatus,
  onApply,
  children,
  priorityLevel,
  distance,
  onApplicationSubmitted,
}) => {
  const { t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const { openModal } = useEventModal();
  const { currentUser } = useAuth();
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(true);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const displayTime = event.startTime && event.endTime
    ? `${event.startTime} - ${event.endTime}`
    : (event.time_from || event.event_time);

  const mapQuery = encodeURIComponent(`${event.full_address || event.fullAddress || ''}, ${event.city || ''}`);

  useEffect(() => {
    const checkApplicationStatus = async () => {
      if (!currentUser?.id || !event?.id) {
        setCheckingStatus(false);
        return;
      }

      try {
        const { data: applications, error } = await supabase
          .from('doctor_applications')
          .select('id, status')
          .eq('event_id', event.id)
          .eq('doctor_id', currentUser.id)
          .in('status', ACTIVE_APPLICATION_STATUSES);

        if (error) {
          console.error('Error checking application status:', error);
          setHasApplied(false);
          setApplicationStatus(null);
        } else if (applications && applications.length > 0) {
          setHasApplied(true);
          setApplicationStatus(applications[0]?.status);
        } else {
          setHasApplied(false);
          setApplicationStatus(null);
        }
      } catch (err) {
        console.error('Unexpected error checking application:', err);
        setHasApplied(false);
        setApplicationStatus(null);
      } finally {
        setCheckingStatus(false);
      }
    };

    checkApplicationStatus();

    const channel = supabase
      .channel(`event_${event.id}_applications`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'doctor_applications',
        filter: `event_id=eq.${event.id}`,
      }, (payload) => {
        console.log('Application status changed:', payload);
        if (payload.new?.doctor_id === currentUser?.id) {
          if (payload.eventType === 'DELETE' || payload.new?.status === 'rejected') {
            setHasApplied(false);
            setApplicationStatus(null);
          } else {
            setHasApplied(true);
            setApplicationStatus(payload.new?.status);
          }
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [event?.id, currentUser?.id]);

  useEffect(() => {
    if (onApplicationSubmitted) {
      const refreshStatus = async () => {
        setCheckingStatus(true);
        try {
          const { data: applications, error } = await supabase
            .from('doctor_applications')
            .select('id, status')
            .eq('event_id', event.id)
            .eq('doctor_id', currentUser.id)
            .in('status', ACTIVE_APPLICATION_STATUSES);

          if (error) {
            console.error('Error checking application status:', error);
            setHasApplied(false);
            setApplicationStatus(null);
          } else if (applications && applications.length > 0) {
            setHasApplied(true);
            setApplicationStatus(applications[0]?.status);
          } else {
            setHasApplied(false);
            setApplicationStatus(null);
          }
        } catch (err) {
          console.error('Unexpected error checking application:', err);
          setHasApplied(false);
          setApplicationStatus(null);
        } finally {
          setCheckingStatus(false);
        }
      };

      refreshStatus();
    }
  }, [onApplicationSubmitted, event?.id, currentUser?.id]);

  const handleApply = (e) => {
    e.stopPropagation();
    if (onApply) {
      onApply(event);
    } else {
      openModal(event);
    }
  };

  const isRecommended = priorityLevel === 1;
  const isNearby = priorityLevel === 2 || priorityLevel === 1;
  const matchesSpecialty = priorityLevel === 1 || priorityLevel === 3;
  const displayDistance = distance !== undefined ? distance : event.distance;
  const isEventClosed = isDoctorSelectedStatus(event.status) || isApplicationSentStatus(event.status);

  return (
    <div className={`bg-white border border-gray-200 rounded-[16px] p-4 md:p-5 shadow-sm hover:shadow-lg transition-all duration-200 flex flex-col group mb-4 md:mb-6 relative overflow-hidden ${isRecommended ? 'border-gray-300 shadow-gray-200/50' : ''}`}>
      {displayDistance !== undefined && displayDistance !== null && (
        <div className="absolute top-0 right-0 bg-gray-800 text-white text-[11px] md:text-[12px] font-black px-3 py-1 md:py-1.5 rounded-bl-[16px] shadow-sm flex items-center gap-1.5 z-10">
          <Navigation className="w-3.5 h-3.5" />
          {displayDistance.toFixed(1)} km
        </div>
      )}

      <div className="flex flex-wrap gap-2 md:gap-2 mb-3 md:mb-4 mt-2">
        {isRecommended && <span className="text-[10px] md:text-[11px] font-bold px-2 py-1 rounded-md border badge-recommended flex items-center gap-1"><Star className="w-3 h-3" /> Recommended</span>}
        {isNearby && !isRecommended && <span className="text-[10px] md:text-[11px] font-bold px-2 py-1 rounded-md border badge-nearby flex items-center gap-1"><MapPin className="w-3 h-3" /> Nearby</span>}
        {matchesSpecialty && !isRecommended && <span className="text-[10px] md:text-[11px] font-bold px-2 py-1 rounded-md border badge-specialty flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Matches</span>}
      </div>

      <div className="flex items-start justify-between mb-4 md:mb-5 gap-3 md:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 md:gap-3 mb-2 flex-wrap">
            <h3 className="text-[18px] md:text-[20px] font-black text-gray-900 truncate">
              {event.sport_type}
            </h3>
            {event.urgency_level === 'urgent' && (
              <span className="text-gray-700 bg-gray-100 px-2 py-0.5 rounded text-[11px] md:text-[12px] font-black uppercase tracking-wider border border-gray-200">Urgent</span>
            )}
          </div>
          <SpecialtyBadge specialty={event.required_speciality} />
        </div>
        <div className="shrink-0 pt-1">
          <StatusBadge status={event.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 mb-4 md:mb-5 bg-gray-50 p-3 md:p-4 rounded-xl border border-gray-100">
        <div className="flex flex-col gap-2 md:gap-3">
          <div className="flex items-center text-gray-700 font-semibold">
            <Calendar className="w-[16px] h-[16px] md:w-[18px] md:h-[18px] mr-2 md:mr-3 text-gray-400 shrink-0" />
            <span className="text-[13px] md:text-[14px]">{event.date_from ? formatDate(event.date_from) : formatDate(event.event_date || event.eventDate)}</span>
          </div>
          <div className="flex items-center text-gray-700 font-semibold">
            <Clock className="w-[16px] h-[16px] md:w-[18px] md:h-[18px] mr-2 md:mr-3 text-gray-400 shrink-0" />
            <span className="text-[13px] md:text-[14px]">{displayTime}</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-start text-gray-700 font-semibold">
            <MapPin className="w-[16px] h-[16px] md:w-[18px] md:h-[18px] mr-2 md:mr-3 text-gray-400 shrink-0 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[13px] md:text-[14px] truncate text-gray-900 font-bold">{event.city || event.location_name}</span>
              <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="text-[11px] md:text-[12px] text-gray-600 hover:text-gray-800 hover:underline mt-1 font-medium line-clamp-2 leading-snug">
                {event.full_address || event.fullAddress}
              </a>
            </div>
          </div>
        </div>
      </div>

      {event.description && (
        <div className="mb-4 md:mb-5 flex items-start text-gray-600 font-medium">
          <AlignLeft className="w-[14px] h-[14px] md:w-[16px] md:h-[16px] mr-2 md:mr-3 text-gray-400 shrink-0 mt-1" />
          <p className="text-[13px] md:text-[14px] leading-relaxed line-clamp-3">
            {event.description}
          </p>
        </div>
      )}

      <div className="flex items-center text-gray-500 font-semibold mb-4 md:mb-6">
        <Users className="w-[14px] h-[14px] md:w-[16px] md:h-[16px] mr-2 text-gray-400" />
        <span className="text-[12px] md:text-[13px]">{event.participants_count || event.participantsCount} Expected Participants</span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between pt-4 md:pt-5 border-t border-gray-100 gap-4 mt-auto">
        <div className="flex flex-col w-full sm:w-auto text-left">
          <span className="text-[10px] md:text-[11px] text-gray-500 font-black uppercase tracking-widest mb-0.5 md:mb-1">Compensation</span>
          <div className="flex items-baseline gap-1">
            <span className="text-[20px] md:text-[24px] font-black text-gray-800">${event.offered_hourly_rate_usd || event.salaryAmount}</span>
            <span className="text-[13px] md:text-[14px] font-bold text-gray-500">/hr</span>
          </div>
        </div>

        <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 md:gap-3 flex-1">
          {requestStatus === 'Pending' && <div className="py-2.5 px-4 md:px-6 bg-gray-100 rounded-xl border border-gray-200 font-bold text-gray-700 text-[13px] md:text-[14px] text-center min-h-[44px] flex items-center justify-center">Request sent</div>}
          {requestStatus === 'Approved' && <div className="py-2.5 px-4 md:px-6 bg-gray-200 rounded-xl border border-gray-300 font-bold text-gray-800 text-[13px] md:text-[14px] text-center min-h-[44px] flex items-center justify-center">Attending</div>}

          {!requestStatus && (
            <div className="flex flex-col sm:flex-row gap-2 md:gap-3 w-full">
              <button onClick={(e) => { e.stopPropagation(); navigate(`/event/${event.id}`); }} className="h-11 md:h-12 min-h-[44px] px-4 md:px-6 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition whitespace-nowrap w-full sm:w-auto">
                Details
              </button>
              {children ? (
                <div className="w-full sm:w-auto [&>button]:h-11 [&>button]:md:h-12 [&>button]:min-h-[44px] [&>button]:px-6 [&>button]:bg-gray-800 [&>button]:text-white [&>button]:font-black [&>button]:rounded-xl [&>button]:hover:bg-gray-900 [&>button]:transition [&>button]:w-full [&>button]:sm:w-auto">{children}</div>
              ) : hasApplied ? (
                <button disabled className="h-11 md:h-12 min-h-[44px] px-6 md:px-8 bg-green-100 text-green-700 font-black rounded-xl cursor-not-allowed whitespace-nowrap w-full sm:w-auto border-2 border-green-200 flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Application Submitted
                </button>
              ) : isEventClosed ? (
                <button disabled className="h-11 md:h-12 min-h-[44px] px-6 md:px-8 bg-gray-300 text-gray-500 font-black rounded-xl cursor-not-allowed whitespace-nowrap w-full sm:w-auto">
                  {isDoctorSelectedStatus(event.status) ? 'Doctor Selected' : 'Application Sent'}
                </button>
              ) : checkingStatus ? (
                <button disabled className="h-11 md:h-12 min-h-[44px] px-6 md:px-8 bg-gray-200 text-gray-500 font-black rounded-xl cursor-not-allowed whitespace-nowrap w-full sm:w-auto">
                  Loading...
                </button>
              ) : (
                <button onClick={handleApply} className="h-11 md:h-12 min-h-[44px] px-6 md:px-8 bg-gray-800 text-white font-black rounded-xl hover:bg-gray-900 transition whitespace-nowrap w-full sm:w-auto">
                  Apply Now
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(EventCard);