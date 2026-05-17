import React, { useState, useContext } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { LanguageContext } from '@/contexts/LanguageContext';

const ReviewForm = ({ onSubmit }) => {
  const { t } = useContext(LanguageContext);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) {
      return;
    }
    onSubmit({ rating, comment });
    setRating(0);
    setComment('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="text-gray-900 mb-2 block font-medium">{t('rating')}</Label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(0)}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center transition-transform hover:scale-110"
            >
              <Star
                className={`w-8 h-8 transition-colors ${
                  star <= (hoveredRating || rating)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="comment" className="text-gray-900 mb-2 block font-medium">
          {t('yourReview')}
        </Label>
        <Textarea
          id="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience..."
          className="bg-white border-gray-200 text-[#1f2937] placeholder:text-[#9ca3af] min-h-[100px] focus-visible:ring-blue-500"
          rows={4}
        />
      </div>

      <Button 
        type="submit" 
        className="w-full min-h-[48px] bg-primary hover:bg-primary/90 text-white font-semibold"
        disabled={rating === 0}
      >
        {t('submit')}
      </Button>
    </form>
  );
};

export default ReviewForm;