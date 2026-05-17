import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { supabase } from '@/lib/supabaseClient';
import { Star, MapPin, Award, Search, User, DollarSign } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const ClientDoctorsDirectoryPage = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    // Fetch fresh from Supabase on component mount
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'doctor')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setDoctors(data);
    } else if (error) {
      console.error("Error fetching doctors:", error);
    }
    setLoading(false);
  };

  const filteredDoctors = doctors.filter(doc => 
    doc.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    doc.doctor_speciality?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Helmet>
        <title>Providers · SportMedConnect</title>
        <meta name="description" content="Browse qualified medical service providers available for your events." />
      </Helmet>

      <div className="min-h-screen bg-white p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-12 pb-24">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div>
              <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><User className="text-blue-600" /></div> 
                Find providers
              </h1>
              <p className="text-slate-600 font-medium mt-1">Discover and hire certified medical service providers for your events.</p>
            </div>
            <div className="relative w-full md:w-[400px]">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
              <Input 
                placeholder="Search by name, city, specialty..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-14 h-14 bg-white border-slate-200 rounded-2xl text-slate-900 font-bold text-[15px] placeholder:text-slate-300 placeholder:font-medium shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center text-slate-400 font-bold py-20 flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              Loading providers...
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-20 text-center">
              <Search className="w-16 h-16 text-slate-200 mx-auto mb-6" />
              <p className="text-2xl text-slate-900 font-black mb-2">No providers found</p>
              <p className="text-slate-500 font-medium">Try adjusting your search filters or browse other areas.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDoctors.map(doc => (
                <div 
                  key={doc.id} 
                  onClick={() => navigate(`/doctor-profile/${doc.id}`)}
                  className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm cursor-pointer hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all group flex flex-col relative"
                >
                  <div className="flex items-start gap-5 mb-8">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300">
                      {doc.avatar_url ? (
                        <img src={doc.avatar_url} alt={doc.full_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl text-slate-300 font-black">
                          {doc.full_name?.charAt(0) || 'D'}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-black text-xl text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{doc.full_name}</h3>
                      <div className="bg-slate-50 text-slate-600 text-[11px] font-black uppercase tracking-tight px-3 py-1 rounded-lg border border-slate-100 w-fit mt-1.5 line-clamp-1">
                        {doc.doctor_speciality || 'Practitioner'}
                      </div>
                      <div className="flex items-center gap-1.5 mt-3 text-yellow-400 font-black text-sm">
                        <Star className="w-4 h-4 fill-current" /> 
                        <span className="text-slate-900 font-black tracking-tight">{doc.average_rating?.toFixed(1) || '0.0'}</span>
                        <span className="text-slate-300 font-bold ml-1">({doc.reviews_count || 0})</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 text-[14px] font-bold text-slate-400 pt-6 border-t border-slate-50 mt-auto">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2 text-slate-300"><MapPin className="w-4 h-4" /> Location</span>
                      <span className="text-slate-900 truncate ml-4">{doc.city || 'Anywhere'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2 text-slate-300"><DollarSign className="w-4 h-4" /> Hourly Rate</span>
                      <span className="text-emerald-600 font-black">${doc.hourly_rate_usd || 0}<span className="text-slate-300 font-bold">/hr</span></span>
                    </div>
                    
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl mt-4 group-hover:shadow-lg group-hover:shadow-blue-500/20 transition-all">
                      View profile
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ClientDoctorsDirectoryPage;