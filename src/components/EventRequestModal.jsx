import React, { useState, useContext, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { LanguageContext } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { sendApplicationSubmittedEmail, sendApplicationNotificationEmail } from '@/utils/emailService';

const EventRequestModal = ({ isOpen, onClose, event, doctorId, onSubmitSuccess }) => {
  const { t } = useContext(LanguageContext);
  const { toast } = useToast();
  const { currentUser } = useAuth();

  const [rate, setRate] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRate('');
      setMessage('');
      setIsSubmitting(false);
    }
  }, [isOpen, event, doctorId, currentUser]);

  const handleSubmit = async () => {
    console.log('=== APPLY FUNCTION CALLED ===');
    setIsSubmitting(true);

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        console.error('Auth error:', authError);
        toast({ title: 'Error', description: 'You must be logged in to apply.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
      }

      const docId = user.id;

      if (!event?.id) {
        toast({ title: 'Error', description: 'Missing event information.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
      }

      const baseRate = event?.hourly_rate_offered || event?.salaryAmount || event?.offered_hourly_rate_usd || 0;
      const proposedRateNum = rate ? parseFloat(rate) : parseFloat(baseRate);

      if (rate && (proposedRateNum < 0 || Number.isNaN(proposedRateNum))) {
        toast({ title: 'Validation Error', description: 'Proposed rate must be a valid positive number.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
      }

      const payload = {
        doctor_id: docId,
        event_id: event.id,
        status: 'pending',
        proposed_hourly_rate_usd: proposedRateNum,
        message: message.trim() || null,
      };

      const { error: appError } = await supabase
        .from('doctor_applications')
        .insert([payload]);

      if (appError) {
        const isDuplicate = appError.code === '23505' || appError.message?.toLowerCase().includes('duplicate key');
        toast({
          title: 'Application Failed',
          description: isDuplicate ? 'You have already applied to this event.' : `Failed to submit: ${appError.message}`,
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }

      console.log('Application created successfully');
      toast({ title: 'Success', description: 'Application submitted successfully!' });

      const eventTitle = event.sport_type || event.sport || 'Event';
      const eventDate = event.event_date || event.date_from || event.start_datetime || 'TBD';

      if (currentUser?.email) {
        try {
          const docRes = await sendApplicationSubmittedEmail(
            currentUser.email,
            currentUser.full_name || 'Doctor',
            eventTitle,
            eventDate
          );

          if (!docRes.success) {
            console.error('Doctor confirmation email failed:', docRes.error);
          }
        } catch (emailErr) {
          console.error('Failed to send doctor confirmation email:', emailErr);
        }
      }

      const creatorId = event.creator_id || event.creator?.id;
      const creatorEmail = event.creator?.email || null;
      const creatorName = event.creator?.full_name || 'Organizer';

      if (creatorId || creatorEmail) {
        try {
          let creatorData = null;

          if (creatorEmail) {
            creatorData = { email: creatorEmail, full_name: creatorName };
          } else {
            const { data, error: creatorError } = await supabase
              .from('users')
              .select('email, full_name')
              .eq('id', creatorId)
              .single();

            if (creatorError) {
              throw creatorError;
            }

            creatorData = data;
          }

          if (creatorData?.email) {
            const orgRes = await sendApplicationNotificationEmail(
              creatorData.email,
              creatorData.full_name || 'Organizer',
              currentUser?.full_name || 'A Doctor',
              eventTitle,
              eventDate,
              proposedRateNum
            );

            if (!orgRes.success) {
              console.error('Organizer notification email failed:', orgRes.error);
            }
          }
        } catch (emailErr) {
          console.error('Failed to send organizer notification email:', emailErr);
        }
      }

      window.dispatchEvent(new CustomEvent('dashboard-refresh', { detail: { eventId: event.id } }));
      if (onSubmitSuccess) onSubmitSuccess();
      onClose();
    } catch (err) {
      console.error('Application submission error:', err);
      toast({ title: 'Unexpected Error', description: err.message || 'An unexpected error occurred.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (!event) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border border-[rgba(0,0,0,0.08)] text-gray-900 w-[90%] max-w-[500px] rounded-[16px] p-8 shadow-[0_10px_25px_rgba(0,0,0,0.1)]">
        <DialogTitle className="text-[20px] font-bold text-gray-900 mb-2">
          {t('respondToEvent') || 'Apply for Event'}
        </DialogTitle>

        <div className="flex flex-col gap-6">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
            <h4 className="font-bold text-slate-900 text-lg">
              {event.sport_type || event.sport || 'Sports Event'}
            </h4>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-slate-600">
              <div><span className="font-semibold block text-slate-800">Date</span> {formatDate(event.eventDate || event.date_from || event.start_datetime)}</div>
              <div><span className="font-semibold block text-slate-800">Time</span> {event.time_from || event.eventTime || 'TBD'}</div>
              <div className="col-span-2"><span className="font-semibold block text-slate-800">Location</span> {event.location_name ? `${event.location_name}, ` : ''}{event.city}</div>
              <div className="col-span-2 mt-1">
                <span className="font-semibold text-slate-800 mr-2">Offered Rate:</span>
                <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                  ${event.hourly_rate_offered || event.salaryAmount || event.offered_hourly_rate_usd} / hr
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-800 font-bold">Your proposed hourly rate</Label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-gray-500 font-medium text-[14px] pointer-events-none">$</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="pl-8 pr-12 font-medium bg-white text-gray-900"
                placeholder={event.hourly_rate_offered || event.salaryAmount || event.offered_hourly_rate_usd}
              />
              <span className="absolute right-3 text-gray-400 text-[14px] font-medium pointer-events-none">/ hr</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-800 font-bold">Message to Organizer (optional)</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly introduce yourself..."
              className="min-h-[100px] resize-none bg-white text-gray-900"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-11">
              {isSubmitting ? 'Sending...' : (t('submit') || 'Submit Application')}
            </Button>
            <Button variant="outline" onClick={onClose} disabled={isSubmitting} className="w-full font-semibold h-11 border-slate-200">
              {t('cancel') || 'Cancel'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EventRequestModal;