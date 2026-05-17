import React, { useContext, memo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Star } from 'lucide-react';
import { LanguageContext } from '@/contexts/LanguageContext';
import SpecialtyBadge from '@/components/SpecialtyBadge';

const DoctorCard = ({ doctor, children }) => {
  const { t } = useContext(LanguageContext);

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-[14px] h-[14px] md:w-[16px] md:h-[16px] ${i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`}
      />
    ));
  };

  return (
    <div className="bg-[#ffffff] border border-[rgba(0,0,0,0.08)] rounded-[12px] md:rounded-[16px] p-4 md:p-6 shadow-[0_4px_6px_rgba(0,0,0,0.07)] hover:shadow-[0_10px_15px_rgba(0,0,0,0.05)] transition-all duration-200 flex flex-col h-full group">
      <div className="flex items-center gap-4 md:gap-5 mb-4 md:mb-6">
        <Avatar className="w-[48px] h-[48px] md:w-[64px] md:h-[64px] border border-[rgba(0,0,0,0.08)] shadow-sm shrink-0">
          <AvatarImage src={doctor.avatar_url} alt={doctor.name} loading="lazy" className="object-cover" />
          <AvatarFallback className="bg-[#f3f4f6] text-[#4b5563] text-[16px] md:text-[18px] font-medium">
            {doctor.name?.split(' ').map(n => n[0]).join('') || 'D'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <h3 className="text-[16px] md:text-[18px] font-semibold text-[#1f2937] mb-1 md:mb-1.5 truncate">{doctor.name}</h3>
          
          <div className="mb-2">
            <SpecialtyBadge specialty={doctor.doctor_specialty || doctor.speciality} />
          </div>
          
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex">
              {renderStars(doctor.avg_rating || 0)}
            </div>
            <span className="text-[13px] md:text-[14px] font-medium text-[#1f2937]">{doctor.avg_rating || 'New'}</span>
            <span className="text-[12px] text-[#9ca3af] font-medium ml-1">({doctor.rating_count || 0} {t('reviews')})</span>
          </div>
        </div>
      </div>

      <div className="space-y-4 md:space-y-5 flex-grow flex flex-col justify-between">
        <div className="flex flex-wrap gap-2">
          {doctor.sports?.slice(0, 3).map((sport, index) => (
            <span key={index} className="sport-tag">
              {sport}
            </span>
          ))}
          {doctor.sports?.length > 3 && (
            <span className="sport-tag">
              +{doctor.sports.length - 3}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 md:pt-5 border-t border-[rgba(0,0,0,0.08)]">
          <span className="text-[13px] md:text-[14px] text-[#6b7280] font-medium truncate pr-2">{doctor.doctor_city || doctor.city}</span>
          <div className="flex items-baseline gap-1 shrink-0">
            <span className="text-[16px] md:text-[18px] font-semibold text-[#1f2937]">${doctor.hourly_rate || 0}</span>
            <span className="text-[13px] md:text-[14px] text-[#9ca3af] font-medium">/hr</span>
          </div>
        </div>
      </div>

      {children && <div className="mt-4 md:mt-5 flex flex-col">{children}</div>}
    </div>
  );
};

export default memo(DoctorCard);