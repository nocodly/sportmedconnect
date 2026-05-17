import React, { useContext, useState } from 'react';
import { Calendar, Users, MailOpen } from 'lucide-react';
import { LanguageContext } from '@/contexts/LanguageContext';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { getEvent, cancelEventRequest } from '@/utils/storageUtils';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

const SentRequestsList = ({ requests, onBrowseClick, onRequestsUpdated }) => {
  const { t } = useContext(LanguageContext);
  const { toast } = useToast();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case 'Pending':
        return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', label: t('onReview') || 'On review' };
      case 'Approved':
        return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', label: t('approved') || 'Approved' };
      case 'Rejected':
        return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', label: t('rejected') || 'Rejected' };
      case 'Cancelled':
      default:
        return { bg: 'bg-gray-100', border: 'border-gray-200', text: 'text-gray-600', label: t('cancelledStatus') || 'Cancelled' };
    }
  };

  const handleCancelConfirm = () => {
    if (selectedRequest) {
      cancelEventRequest(selectedRequest.id);
      toast({
        title: t('requestCancelled') || 'Request cancelled',
      });
      if (onRequestsUpdated) onRequestsUpdated();
    }
    setCancelModalOpen(false);
    setSelectedRequest(null);
  };

  const openCancelModal = (request) => {
    setSelectedRequest(request);
    setCancelModalOpen(true);
  };

  if (!requests || requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center pt-16 pb-8 px-4 text-center">
        <MailOpen className="w-16 h-16 text-gray-300 mb-6" strokeWidth={1.5} />
        <h3 className="text-xl font-semibold text-gray-900 mb-3">
          {t('noRequestsTitle') || "You haven't sent any requests yet"}
        </h3>
        <p className="text-base text-gray-500 mb-6 max-w-sm">
          {t('noRequestsDesc') || "Browse nearby events and tap 'I Can Attend' to send a request."}
        </p>
        <Button onClick={onBrowseClick} className="px-8 min-w-[200px]">
          {t('browseEvents') || 'Browse Events'}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requests.map(request => {
        const event = getEvent(request.event_id);
        if (!event) return null; // Fallback if event deleted

        const statusConfig = getStatusConfig(request.status);
        const displayTime = event.startTime && event.endTime ? `${event.startTime} – ${event.endTime}` : event.eventTime;

        return (
          <div key={request.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
            <div className="flex justify-between items-start mb-4 gap-4">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 truncate">{event.sportType || event.sport}</h3>
                <p className="text-sm text-gray-500 truncate">{event.event_required_specialty || event.required_speciality}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${statusConfig.bg} ${statusConfig.border} ${statusConfig.text} shrink-0`}>
                {statusConfig.label}
              </span>
            </div>

            <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
              <div className="text-sm font-semibold text-gray-900 truncate flex items-center gap-1">
                📍 {event.city || event.event_city}
              </div>
              <div className="text-xs text-gray-500 mt-1 truncate">{event.fullAddress || event.event_address}</div>
            </div>

            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
                <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{formatDate(event.eventDate || event.start_datetime)} • {displayTime}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
                <Users className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{event.participantsCount || event.participants} {t('participants')?.toLowerCase() || 'participants'}</span>
              </div>
            </div>

            <div className="flex items-end justify-between mt-5 pt-4 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block mb-1">Pay</span>
                <div className="text-lg font-bold text-gray-900">
                  ${event.salaryAmount || event.hourly_rate_offered} <span className="text-sm font-medium text-gray-500">/ hr</span>
                </div>
              </div>

              {request.status === 'Pending' && (
                <Button
                  variant="outline"
                  onClick={() => openCancelModal(request)}
                  className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  {t('cancelRequest') || 'Cancel request'}
                </Button>
              )}

              {request.status === 'Approved' && (
                <p className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                  {t('attendingEvent') || "You're attending"}
                </p>
              )}

              {request.status === 'Rejected' && (
                <p className="text-sm text-red-600 font-medium bg-red-50 px-3 py-1.5 rounded-lg border border-red-100">
                  {t('requestRejected') || "Request rejected"}
                </p>
              )}

              {request.status === 'Cancelled' && (
                <p className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200">
                  {t('requestCancelled') || "Cancelled"}
                </p>
              )}
            </div>
          </div>
        );
      })}

      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="bg-white border-gray-200 text-gray-900 sm:max-w-[400px] w-[95vw] rounded-xl p-6 shadow-xl">
          <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
            {t('cancelRequest') || 'Cancel request'}?
          </h3>
          <p className="text-sm text-gray-500 mb-6 text-center">
            This action will withdraw your application for this event.
          </p>
          <div className="flex flex-col gap-3">
            <Button
              variant="destructive"
              onClick={handleCancelConfirm}
              className="w-full text-base font-semibold py-6"
            >
              {t('cancelRequest') || 'Cancel request'}
            </Button>
            <Button
              variant="outline"
              onClick={() => setCancelModalOpen(false)}
              className="w-full text-base font-semibold py-6"
            >
              {t('keepRequest') || 'Keep request'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SentRequestsList;