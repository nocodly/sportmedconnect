import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const SPECIALTIES = [
  "Sports Medicine", 
  "Physiotherapy", 
  "Orthopedics", 
  "Paramedic", 
  "Massage Therapy", 
  "Rehabilitation", 
  "Nutrition"
];

const SPORTS = [
  "Football", 
  "Basketball", 
  "Tennis", 
  "Running", 
  "Cycling", 
  "Swimming", 
  "Martial Arts", 
  "Volleyball"
];

const DoctorSpecialtiesAndSports = ({ specialties = [], sportsTypes = [], onChange, errors = {} }) => {
  const handleSpecialtyChange = (specialty, checked) => {
    if (checked) {
      onChange('specialties', [...specialties, specialty]);
    } else {
      onChange('specialties', specialties.filter(s => s !== specialty));
    }
  };

  const handleSportChange = (sport, checked) => {
    if (checked) {
      onChange('sports_types', [...sportsTypes, sport]);
    } else {
      onChange('sports_types', sportsTypes.filter(s => s !== sport));
    }
  };

  return (
    <div className="space-y-8 bg-slate-50 p-6 rounded-xl border border-slate-100">
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Specialties</h3>
          <p className="text-sm text-slate-500 mb-3">Select your areas of medical expertise.</p>
          {errors.specialties && <p className="text-sm text-red-500 font-semibold mb-2">{errors.specialties}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {SPECIALTIES.map(s => (
            <div key={s} className="flex items-center space-x-3 bg-white p-2 rounded-lg border border-slate-200">
              <Checkbox 
                id={`spec-${s}`} 
                checked={specialties.includes(s)} 
                onCheckedChange={(checked) => handleSpecialtyChange(s, checked)} 
              />
              <Label htmlFor={`spec-${s}`} className="text-slate-700 cursor-pointer font-medium leading-none">{s}</Label>
            </div>
          ))}
        </div>
      </div>

      <div className="h-px bg-slate-200 w-full" />

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Sports Types</h3>
          <p className="text-sm text-slate-500 mb-3">Select the sports you have experience with.</p>
          {errors.sportsTypes && <p className="text-sm text-red-500 font-semibold mb-2">{errors.sportsTypes}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {SPORTS.map(s => (
            <div key={s} className="flex items-center space-x-3 bg-white p-2 rounded-lg border border-slate-200">
              <Checkbox 
                id={`sport-${s}`} 
                checked={sportsTypes.includes(s)} 
                onCheckedChange={(checked) => handleSportChange(s, checked)} 
              />
              <Label htmlFor={`sport-${s}`} className="text-slate-700 cursor-pointer font-medium leading-none">{s}</Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DoctorSpecialtiesAndSports;