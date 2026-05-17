import React from 'react';

const DoctorSpecialtyBadges = ({ specialties = [] }) => {
  if (!specialties || specialties.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {specialties.map((spec, i) => (
        <span 
          key={i} 
          className="rounded-full px-3 py-1 text-[13px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 shadow-sm"
        >
          {spec}
        </span>
      ))}
    </div>
  );
};

export default DoctorSpecialtyBadges;