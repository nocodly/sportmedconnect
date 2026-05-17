import React, { useState, useEffect, useContext } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import DoctorCard from '@/components/DoctorCard';
import CustomDropdown from '@/components/CustomDropdown';
import { getUsers, getSpecialtyList } from '@/utils/storageUtils';
import { LanguageContext } from '@/contexts/LanguageContext';
import { Search, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';

const ClientDoctorsPage = () => {
  const { t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [cityFilter, setCityFilter] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  
  const [isLoading, setIsLoading] = useState(true);
  const [doctors, setDoctors] = useState([]);

  const specialties = getSpecialtyList();

  useEffect(() => {
    const timer = setTimeout(() => {
      const allUsers = getUsers();
      setDoctors(allUsers.filter(u => u.role === 'doctor'));
      setIsLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  const filteredDoctors = doctors.filter(doctor => {
    const matchSearch = doctor.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase());
    const matchCity = cityFilter && cityFilter !== 'all' ? (doctor.doctor_city === cityFilter || doctor.city === cityFilter) : true;
    const docSpecialty = doctor.doctor_specialty || doctor.speciality;
    const matchSpecialty = specialtyFilter && specialtyFilter !== 'all' ? docSpecialty === specialtyFilter : true;
    
    return matchSearch && matchCity && matchSpecialty;
  });

  const uniqueCities = [...new Set(doctors.map(d => d.doctor_city || d.city))].filter(Boolean);
  const cityOptions = [
    { value: 'all', label: 'All Cities' },
    ...uniqueCities.map(city => ({ value: city, label: city }))
  ];

  return (
    <>
      <Helmet>
        <title>Providers near you · SportMedConnect</title>
        <meta name="description" content="Browse and connect with qualified medical service providers for sports events." />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8 md:py-16 pb-24 md:pb-16 w-full">
        
        <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-bold text-[#1f2937] mb-6 md:mb-8">
          Providers near you
        </h1>

        <div className="bg-[#ffffff] border border-[rgba(0,0,0,0.08)] rounded-[12px] md:rounded-[16px] p-4 md:p-6 lg:p-8 shadow-[0_4px_6px_rgba(0,0,0,0.07)] mb-6 md:mb-8">
          <div className="space-y-4 md:space-y-5 flex flex-col">
            
            <div>
              <label className="block text-[13px] md:text-[14px] font-medium text-[#9ca3af] mb-1.5 md:mb-2">Specialty</label>
              <div className="relative">
                <select
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="custom-input appearance-none w-full"
                >
                  <option value="all">All specialties</option>
                  {specialties.map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af] pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              <CustomDropdown
                label="City"
                value={cityFilter || 'all'}
                onChange={setCityFilter}
                options={cityOptions}
                placeholder="Select City"
              />
              
              <div className="relative w-full self-end mt-4 sm:mt-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#9ca3af]" />
                <Input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search providers by name..."
                  className="w-full pl-10 h-12 text-[#1f2937]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Doctors List */}
        <div className="space-y-6">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-[#f3f4f6] rounded-[12px] md:rounded-[16px] h-56 animate-pulse border border-[rgba(0,0,0,0.04)]" />
              ))}
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="text-center py-12 md:py-16 bg-[#ffffff] rounded-[12px] md:rounded-[16px] border border-[rgba(0,0,0,0.08)] shadow-[0_4px_6px_rgba(0,0,0,0.07)] px-4">
              <div className="w-[64px] h-[64px] md:w-[72px] md:h-[72px] bg-[#f9fafb] rounded-full flex items-center justify-center mx-auto mb-4 md:mb-5 border border-[rgba(0,0,0,0.04)]">
                <Search className="w-6 h-6 md:w-8 md:h-8 text-[#9ca3af]" />
              </div>
              <h3 className="text-[18px] md:text-[20px] font-semibold text-[#1f2937] mb-2">No providers found</h3>
              <p className="text-[14px] md:text-[15px] text-[#6b7280] font-regular">Try adjusting your filters to see more providers.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8">
              {filteredDoctors.map(doctor => (
                <DoctorCard key={doctor.id} doctor={doctor}>
                  <Button
                    onClick={() => navigate(`/doctor-profile/${doctor.id}`)}
                    className="w-full mt-auto"
                  >
                    View profile
                  </Button>
                </DoctorCard>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ClientDoctorsPage;