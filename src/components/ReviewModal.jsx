import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { sendReviewNotificationEmail } from '@/utils/emailService';

const ReviewModal = ({ isOpen, onClose, doctorId, doctorName, eventId, onReviewSubmitted }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doctorEmail, setDoctorEmail] = useState('');

  useEffect(() => {
    if (isOpen && doctorId) {
      supabase.from('users').select('email').eq('id', doctorId).single().then(({data}) => {
        if (data) setDoctorEmail(data.email);
      });
    }
  }, [isOpen, doctorId]);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: 'Validation Error', description: 'Please select a rating', variant: 'destructive' });
      return;
    }
    if (!reviewText.trim()) {
      toast({ title: 'Validation Error', description: 'Please write a review', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        doctor_id: doctorId,
        client_id: currentUser.id,
        author_id: currentUser.id,
        rating: rating,
        comment: reviewText,
        created_at: new Date().toISOString()
      };

      if (eventId) {
        payload.event_id = eventId;
      }

      const { error } = await supabase.from('reviews').insert([payload]);

      if (error) throw error;

      try {
        if (doctorEmail) {
          const res = await sendReviewNotificationEmail(
            doctorEmail, 
            doctorName || 'Doctor', 
            currentUser.full_name || 'A client', 
            rating,
            reviewText
          );
          if (!res.success) {
            console.error("Failed to send review email:", res.error);
          }
        }
      } catch (err) {
        console.error('Failed to send review email error:', err);
      }

      toast({ title: 'Success', description: 'Review posted successfully' });
      if (onReviewSubmitted) onReviewSubmitted();
      handleClose();
    } catch (error) {
      console.error(error);
      toast({ 
        title: 'Database Error', 
        description: error.message || 'Failed to post review to the database.', 
        variant: 'destructive' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setReviewText('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Leave a Review for {doctorName}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="flex flex-col items-center space-y-2">
            <Label className="text-slate-700 font-semibold">Rating</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star 
                    className={`w-8 h-8 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`} 
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-slate-700 font-semibold">Your Review</Label>
            <Textarea
              placeholder="Share your experience..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="min-h-[120px] bg-white border-slate-200"
            />
          </div>
        </div>

        <DialogFooter className="flex gap-2 sm:justify-end">
          <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Review'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewModal;