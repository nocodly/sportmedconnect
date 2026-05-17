import React from 'react';
import { Star } from 'lucide-react';

const ReviewsList = ({ reviews = [] }) => {
  const totalReviews = reviews.length;
  
  const averageRating = totalReviews > 0 
    ? (reviews.reduce((acc, curr) => acc + (curr.rating || 0), 0) / totalReviews).toFixed(1)
    : '0.0';

  const recentReviews = [...reviews]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
        <div className="flex flex-col items-center p-4 bg-slate-50 rounded-2xl min-w-[120px]">
          <span className="text-3xl font-black text-slate-900">{averageRating}</span>
          <div className="flex text-yellow-400 my-1">
            <Star className="w-4 h-4 fill-current" />
          </div>
          <span className="text-slate-500 text-sm font-medium">{totalReviews} reviews</span>
        </div>
      </div>

      {recentReviews.length === 0 ? (
        <div className="text-center py-10 border-2 border-dashed border-slate-100 rounded-2xl">
          <p className="text-slate-500 font-medium">No reviews yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {recentReviews.map((review) => (
            <div key={review.id} className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-slate-900">
                    {review.author?.full_name || review.client?.full_name || 'Anonymous User'}
                  </p>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    {formatDate(review.created_at)}
                  </p>
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star} 
                      className={`w-4 h-4 ${star <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-100'}`} 
                    />
                  ))}
                </div>
              </div>
              <p className="text-slate-700 text-sm leading-relaxed">
                {review.review_text || review.comment || 'No comment provided.'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsList;