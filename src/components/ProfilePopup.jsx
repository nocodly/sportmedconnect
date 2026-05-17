import React, { useState, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Star, Award, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReviewForm from '@/components/ReviewForm';
import { useAuth } from '@/hooks/useAuth';
import { canClientReviewDoctor, createReview, getReviewsByDoctor, getEvents } from '@/utils/storageUtils';
import { createOrGetConversation } from '@/utils/chatUtils';
import { useToast } from '@/hooks/use-toast';
import { LanguageContext } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';

const ProfilePopup = ({ doctor, open, onClose }) => {
  const { t } = useContext(LanguageContext);
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviews, setReviews] = useState(getReviewsByDoctor(doctor?.id || ''));
  const [isStartingChat, setIsStartingChat] = useState(false);

  const canReview = currentUser?.role === 'client' && canClientReviewDoctor(currentUser.id, doctor?.id);

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  const handleReviewSubmit = async ({ rating, comment }) => {
    const clientEvents = getEvents().filter(e => e.client_id === currentUser.id && e.confirmed_doctor === doctor.id);
    const relatedEvent = clientEvents[0] || { sportType: 'an event' };

    createReview({
      doctor_id: doctor.id,
      client_id: currentUser.id,
      client_name: currentUser.name,
      event_id: relatedEvent.id || 'reviewed',
      rating,
      comment
    });

    setReviews(getReviewsByDoctor(doctor.id));
    setShowReviewForm(false);
    toast({
      title: 'Success',
      description: 'Review submitted successfully',
    });
  };

  const handleSendMessage = async () => {
    if (!currentUser || !doctor?.id) {
      toast({ title: 'Authentication required', description: 'Please sign in to send messages.', variant: 'destructive' });
      return;
    }

    setIsStartingChat(true);
    try {
      const convId = await createOrGetConversation(currentUser.id, doctor.id);
      if (convId) {
        onClose();
        navigate(`/dashboard/chats/${convId}`);
      } else {
        throw new Error("Failed to initialize conversation.");
      }
    } catch (err) {
      console.error("Error starting chat:", err);
      toast({ title: 'Error', description: 'Could not start chat.', variant: 'destructive' });
    } finally {
      setIsStartingChat(false);
    }
  };

  if (!doctor) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-white border-gray-200 text-gray-900 max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-900">Provider profile</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <Avatar className="w-20 h-20 border-2 border-primary">
              <AvatarImage src={doctor.avatar_url} alt={doctor.name} />
              <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                {doctor.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900">{doctor.name}</h3>
              <p className="text-gray-500 font-medium">{doctor.speciality}</p>
              <p className="text-sm text-gray-500 mt-1">{doctor.city}</p>
              
              <div className="flex items-center gap-1 mt-2 bg-gray-50 px-2 py-1 rounded-md w-fit border border-gray-100">
                {renderStars(doctor.avg_rating)}
                <span className="text-sm font-medium text-gray-700 ml-1">
                  {doctor.avg_rating} <span className="text-gray-400 font-normal">({doctor.rating_count} {t('reviews')})</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="text-right flex items-baseline gap-1 bg-blue-50 px-3 py-2 rounded-lg border border-blue-100">
                <div className="text-2xl font-bold text-blue-700">${doctor.hourly_rate}</div>
                <div className="text-sm font-medium text-blue-500">/hr</div>
              </div>
              
              {currentUser && currentUser.id !== doctor.id && (
                <Button 
                  onClick={handleSendMessage} 
                  disabled={isStartingChat}
                  variant="outline" 
                  className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 gap-2"
                >
                  <MessageSquare className="w-4 h-4" /> 
                  {isStartingChat ? 'Starting...' : 'Message'}
                </Button>
              )}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-2">{t('bio')}</h4>
            <p className="text-gray-600 text-sm leading-relaxed">{doctor.bio || 'No biography provided yet.'}</p>
          </div>

          <div>
            <h4 className="font-semibold text-gray-900 mb-2">{t('sports')}</h4>
            <div className="flex flex-wrap gap-2">
              {doctor.sports && doctor.sports.length > 0 ? doctor.sports.map((sport, index) => (
                <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-medium">
                  {sport}
                </Badge>
              )) : (
                <span className="text-sm text-gray-500">No sports specified.</span>
              )}
            </div>
          </div>

          {doctor.certificates && doctor.certificates.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-500" />
                {t('certificates')}
              </h4>
              <div className="space-y-2">
                {doctor.certificates.map((cert, index) => (
                  <div key={index} className="text-gray-700 text-sm flex items-center gap-2 bg-gray-50 p-2 rounded-md border border-gray-100">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    {cert}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-gray-100 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-gray-900 text-lg">{t('reviews')}</h4>
              {canReview && !showReviewForm && (
                <Button
                  onClick={() => setShowReviewForm(true)}
                  className="min-h-[44px]"
                >
                  {t('leaveReview')}
                </Button>
              )}
              {!canReview && currentUser?.role === 'client' && (
                <p className="text-sm text-gray-500 italic">
                  You can only review doctors you've worked with
                </p>
              )}
            </div>

            {showReviewForm && (
              <div className="mb-6 p-5 bg-white shadow-sm rounded-xl border border-gray-200">
                <ReviewForm onSubmit={handleReviewSubmit} />
              </div>
            )}

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="text-gray-500 text-center py-6 bg-gray-50 rounded-xl border border-gray-100">
                  No reviews yet.
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="p-4 bg-white shadow-sm rounded-xl border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-semibold text-gray-900">{review.client_name}</p>
                        <div className="flex items-center gap-1 mt-1">
                          {renderStars(review.rating)}
                        </div>
                      </div>
                      <span className="text-xs text-gray-500 font-medium">
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mt-2">{review.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProfilePopup;