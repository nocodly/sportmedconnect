import React from 'react';

const DoctorSportsBadges = ({ sportsTypes = [] }) => {
  if (!sportsTypes || sportsTypes.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {sportsTypes.map((sport, i) => (
        <span 
          key={i} 
          className="rounded-full px-3 py-1 text-[13px] font-semibold bg-green-50 text-green-700 border border-green-100 shadow-sm"
        >
          {sport}
        </span>
      ))}
    </div>
  );
};

export default DoctorSportsBadges;