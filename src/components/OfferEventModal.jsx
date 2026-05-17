import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, DollarSign, CheckCircle2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getClientEvents, createEventOfferAction } from '@/utils/storageUtils';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const OfferEventModal = ({ isOpen, onClose, doctor }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    if (isOpen && currentUser) {
      setIsLoading(true);
      setSuccessData(null);
      setSelectedEventId(null);
      
      // Simulate slight network delay for smooth UX
      setTimeout(() => {
        const clientEvents = getClientEvents(currentUser.id).filter(e => e.status === 'open');
        setEvents(clientEvents);
        setIsLoading(false);
      }, 300);
    }
  }, [isOpen, currentUser]);

  const handleSendOffer = async () => {
    if (!selectedEventId || !doctor || !currentUser) return;
    
    setIsSubmitting(true);
    
    const result = await createEventOfferAction(doctor.id, selectedEventId, currentUser.id);
    
    setIsSubmitting(false);

    if (result.success) {
      const selectedEvent = events.find(e => e.id === selectedEventId);
      setSuccessData(selectedEvent);
      
      if (result.warning) {
        toast({
          title: 'Offer Sent with Warning',
          description: result.warning,
          variant: 'default',
        });
      } else {
        toast({
          title: 'Success!',
          description: `Offer sent successfully to ${doctor.name}!`,
        });
      }

      // Auto close after 4 seconds
      setTimeout(() => {
        if (isOpen) {
          onClose();
          setSuccessData(null);
        }
      }, 4000);
    } else {
      toast({
        title: 'Failed to send offer',
        description: result.error || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateEventClick = () => {
    onClose();
    navigate('/create-event');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg w-[95vw] p-0 overflow-hidden">
        
        {successData ? (
          <div className="p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Offer Sent!</h2>
            <p className="text-gray-600 mb-6">
              Your offer for <span className="font-semibold text-gray-900">{successData.sportType || successData.sport}</span> has been sent to <span className="font-semibold text-gray-900">{doctor?.name}</span>.
            </p>
            <Button onClick={onClose} className="w-full sm:w-auto min-w-[120px]">Close</Button>
          </div>
        ) : (
          <>
            <DialogHeader className="p-6 pb-0">
              <DialogTitle>Select Event to Offer</DialogTitle>
              <DialogDescription>
                Choose an open event to offer to {doctor?.name}.
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 max-h-[60vh] overflow-y-auto">
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <div key={i} className="h-24 bg-gray-100 animate-pulse rounded-xl" />
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No open events</h3>
                  <p className="text-gray-500 mb-6">You haven't created any open events yet.</p>
                  <Button onClick={handleCreateEventClick}>Create event</Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {events.map(event => (
                    <div
                      key={event.id}
                      onClick={() => setSelectedEventId(event.id)}
                      className={cn(
                        "p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 text-left",
                        selectedEventId === event.id 
                          ? "border-blue-500 bg-blue-50/50" 
                          : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{event.sportType || event.sport}</h4>
                        <div className="flex items-center gap-1.5 text-blue-600 font-semibold bg-blue-50 px-2 py-1 rounded">
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>{event.salaryAmount}</span>
                          <span className="text-xs font-medium text-blue-400">
                            {event.salaryType === 'fixed' ? 'Fixed' : '/hr'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span>{formatDate(event.eventDate || event.start_datetime)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                          <span className="truncate">{event.city}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-3 justify-end bg-gray-50/50 rounded-b-lg">
              <Button 
                variant="outline" 
                onClick={onClose}
                disabled={isSubmitting}
                className="order-2 sm:order-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSendOffer}
                disabled={!selectedEventId || isSubmitting || events.length === 0}
                className="order-1 sm:order-2"
              >
                {isSubmitting ? 'Sending...' : 'Send Offer'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default OfferEventModal;