import React, { useContext, useEffect, useState, memo } from 'react';
import { Calendar, Users, MapPin, Clock, Edit, Trash2, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import { LanguageContext } from '@/contexts/LanguageContext';
import SpecialtyBadge from '@/components/SpecialtyBadge';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { useResponseCounter } from '@/hooks/useResponseCounter';

const EventCardClient = ({ event, index, onViewApplicants, onEdit, onCancel, isCreator, applicationCount = 0 }) => {
  const { t } = useContext(LanguageContext);
  const { getResponseCount } = useResponseCounter();
  const [responseCount, setResponseCount] = useState(0);
  
  useEffect(() => {
    if (event?.id) {
      getResponseCount(event.id).then(setResponseCount);
    }
  }, [event, getResponseCount]);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const displayTime = event.startTime && event.endTime ? `${event.startTime} – ${event.endTime}` : (event.time_from || event.event_time);
  const mapQuery = encodeURIComponent(`${event.fullAddress || event.full_address || ''}, ${event.city || ''}`);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.2 }}
      className="bg-[#ffffff] border border-gray-200 rounded-[12px] md:rounded-[16px] p-4 md:p-6 shadow-sm hover:shadow-md transition-all duration-200 relative group flex flex-col mb-4 md:mb-6"
    >
      <div className="absolute top-4 right-4 md:top-6 md:right-6 hidden sm:block">
        <StatusBadge status={event.status} />
      </div>

      <div className="mb-4 md:mb-5 pr-0 sm:pr-[80px] md:pr-[100px]">
        <div className="flex items-center gap-2 flex-wrap mb-2 md:mb-2.5">
          <h3 className="text-[16px] md:text-[18px] font-semibold text-gray-900 truncate">{event.sport_type}</h3>
          {event.urgencyLevel === 'urgent' && (
            <span className="text-gray-700 bg-gray-100 px-2 py-0.5 border border-gray-200 rounded-md font-bold text-[11px] md:text-[12px] uppercase">
              🔥 Urgent
            </span>
          )}
        </div>
        <SpecialtyBadge specialty={event.required_speciality} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 mb-4 md:mb-5 bg-gray-50 p-3 rounded-lg border border-gray-100">
        <div className="flex items-center gap-2 text-[13px] md:text-[14px] text-gray-600 font-medium">
          <Calendar className="w-[14px] h-[14px] md:w-[16px] md:h-[16px] text-gray-400 shrink-0" />
          <span>{event.eventDate ? formatDate(event.eventDate) : formatDate(event.start_datetime || event.date_from || event.event_date)}</span>
          <Clock className="w-[12px] h-[12px] md:w-[14px] md:h-[14px] ml-1 md:ml-2 text-gray-400 shrink-0" />
          <span>{displayTime}</span>
        </div>
        
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[13px] md:text-[14px] text-gray-600 font-medium">
            <MapPin className="w-[14px] h-[14px] md:w-[16px] md:h-[16px] text-gray-400 shrink-0" />
            <span className="truncate">{event.city}</span>
          </div>
          <div className="pl-[22px] md:pl-[26px]">
            <a 
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] md:text-[13px] text-gray-600 hover:text-gray-800 hover:underline leading-relaxed block"
            >
              {event.fullAddress || event.full_address}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[13px] md:text-[14px] text-gray-600 font-medium">
          <Users className="w-[14px] h-[14px] md:w-[16px] md:h-[16px] text-gray-400 shrink-0" />
          <span>{event.participantsCount || event.participants_count} {t('participants')?.toLowerCase() || 'participants'}</span>
        </div>
      </div>

      <div className="flex flex-row items-center justify-between mb-4 md:mb-5 pt-4 md:pt-5 border-t border-gray-100 gap-2 flex-wrap">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[18px] md:text-[20px] font-bold text-gray-800">${event.salaryAmount || event.offered_hourly_rate_usd}</span>
          <span className="text-[12px] md:text-[14px] font-medium text-gray-500">
            {event.salaryType === 'fixed' ? t('fixed') || 'Fixed' : `/${t('perHour') || 'hr'}`}
          </span>
        </div>
        
        <div className="flex gap-2 items-center flex-wrap justify-end">
          {responseCount > 0 && (
            <div className="text-[11px] md:text-[13px] font-bold text-gray-700 bg-gray-100 px-2 md:px-3 py-1 md:py-1.5 rounded-lg border border-gray-200 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" /> {responseCount} Responses
            </div>
          )}
          {applicationCount > 0 && event.status === 'open' ? (
            <div className="text-[11px] md:text-[13px] font-medium text-gray-700 bg-gray-100 px-2 md:px-3 py-1 md:py-1.5 rounded-lg border border-gray-200 shadow-sm text-right">
              {applicationCount} <span className="hidden sm:inline">{applicationCount === 1 ? 'applicant' : 'applicants'}</span>
            </div>
          ) : (
            <div className="text-[11px] md:text-[13px] font-medium text-gray-500">0 applicants</div>
          )}
        </div>
      </div>

      {isCreator && (
        <div className="flex flex-col gap-2 md:gap-3 mt-auto">
          {event.status === 'open' && (
            <Button 
              onClick={() => onViewApplicants(event)}
              className="w-full flex items-center justify-center gap-2 min-h-[44px]"
              variant={applicationCount > 0 || responseCount > 0 ? 'default' : 'secondary'}
            >
              {t('viewApplicants')} {(applicationCount > 0 || responseCount > 0) && <span className="bg-gray-200/20 px-2 py-0.5 rounded text-xs">{applicationCount + responseCount}</span>}
            </Button>
          )}
          
          {event.status === 'open' && (
            <div className="flex gap-2 md:gap-3 w-full flex-col sm:flex-row">
              <Button 
                variant="outline"
                onClick={() => onEdit(event)}
                className="flex-1 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <Edit className="w-4 h-4" /> <span>{t('edit')}</span>
              </Button>
              <Button 
                variant="outline"
                onClick={() => onCancel(event)}
                className="flex-1 text-gray-600 border-gray-200 hover:text-gray-800 hover:bg-gray-100 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" /> <span>{t('delete') || 'Delete'}</span>
              </Button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default memo(EventCardClient);