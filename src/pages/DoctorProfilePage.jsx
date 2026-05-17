import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Star, Upload, X, MapPin, Phone, Mail, Award, Clock, Briefcase, Activity, Edit, Bell } from 'lucide-react';
import OfferJobModal from '@/components/OfferJobModal';
import ReviewModal from '@/components/ReviewModal';
import ReviewsList from '@/components/ReviewsList';
import DoctorSpecialtyBadges from '@/components/DoctorSpecialtyBadges';
import DoctorSportsBadges from '@/components/DoctorSportsBadges';
import EventMap from '@/components/EventMap';
import { useRole } from '@/contexts/RoleContext';
import createLogger from '@/utils/debugLogger';

const logger = createLogger('DoctorProfilePage');

const DoctorProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, isLoading: authLoading } = useAuth();
  const { currentRole } = useRole();
  const { toast } = useToast();
  
  const isOwnProfile = !id || id === currentUser?.id;
  const targetId = id || currentUser?.id;

  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [sportsTypes, setSportsTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const certInputRef = useRef(null);
  const prevRoleRef = useRef(currentRole);
  const prevUserIdRef = useRef(currentUser?.id);

  const isClientViewingDoctor = currentUser && currentRole === 'client' && !isOwnProfile;

  useEffect(() => {
    logger.mount();
    logger.info('Initial state', { 
      targetId, 
      currentUserId: currentUser?.id, 
      currentRole, 
      isOwnProfile 
    });
  }, []);

  // Monitor role and user changes
  useEffect(() => {
    if (prevRoleRef.current !== currentRole) {
      logger.roleChange(prevRoleRef.current, currentRole);
      prevRoleRef.current = currentRole;
    }
    
    if (prevUserIdRef.current !== currentUser?.id) {
      logger.info('User ID changed', { from: prevUserIdRef.current, to: currentUser?.id });
      prevUserIdRef.current = currentUser?.id;
    }
  }, [currentRole, currentUser?.id]);

  // Main data fetching effect - triggers on role change or user change
  useEffect(() => {
    if (!targetId) {
      logger.warn('No targetId available, skipping data fetch');
      return;
    }

    logger.divider('DATA FETCH TRIGGER');
    logger.info('Fetch triggered by', { 
      targetId, 
      currentRole, 
      currentUserId: currentUser?.id,
      isOwnProfile 
    });

    fetchAllData();
  }, [targetId, currentRole, currentUser?.id]);

  const fetchAllData = async () => {
    logger.divider('FETCH ALL DATA START');
    logger.info('Fetching for user ID', targetId);
    logger.stateUpdate('loading', true);
    
    setLoading(true);
    setErrorMsg(null);

    try {
      // STEP 1: Fetch user profile
      logger.query('users', { id: targetId, operation: 'fetch profile' });
      
      const { data: profData, error: profError } = await supabase
        .from('users')
        .select('*')
        .eq('id', targetId);
      
      if (profError) {
        logger.error('User profile fetch', profError);
        throw profError;
      }
      
      const profileResult = profData?.[0];
      
      if (!profileResult) {
        logger.error('User profile not found', { targetId });
        setErrorMsg('Provider profile not found.');
        setProfile(null);
        setLoading(false);
        return;
      }
      
      logger.response('User profile', profileResult);
      logger.stateUpdate('profile', {
        id: profileResult.id,
        full_name: profileResult.full_name,
        role: profileResult.role
      });
      
      setProfile(profileResult);
      
      // STEP 2: Fetch doctor-specific data
      await fetchDoctorData(targetId);
      
      // STEP 3: Fetch reviews
      logger.info('Fetching reviews');
      await fetchReviews();

      // STEP 4: Fetch certificates
      logger.query('certificates', { doctor_id: targetId });
      
      const { data: certData, error: certError } = await supabase
        .from('certificates')
        .select('*')
        .eq('doctor_id', targetId);
        
      if (certError) {
        logger.error('Certificates fetch', certError);
      } else if (certData) {
        logger.response('Certificates', { count: certData.length });
        setCertificates(certData);
      }
      
      logger.divider('FETCH ALL DATA COMPLETE');
      
    } catch (error) {
      logger.error('fetchAllData', error);
      setErrorMsg('Failed to load profile.');
      setProfile(null);
      toast({ 
        title: 'Error', 
        description: `Failed to load profile: ${error.message}`, 
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
      logger.stateUpdate('loading', false);
    }
  };

  const fetchDoctorData = async (userId) => {
    logger.divider('FETCH DOCTOR DATA');
    logger.query('doctors', { 
      id: userId, 
      fields: ['id', 'specialties', 'sports_types'],
      operation: 'fetch doctor-specific data'
    });
    
    try {
      const { data: docData, error: docError } = await supabase
        .from('doctors')
        .select('id, specialties, sports_types')
        .eq('id', userId)
        .maybeSingle();
      
      logger.response('Doctor query', { data: docData, error: docError });
      
      if (docError) {
        if (docError.code === 'PGRST116') {
          logger.warn('No doctor record found (PGRST116)');
          logger.stateUpdate('specialties', []);
          logger.stateUpdate('sportsTypes', []);
          setSpecialties([]);
          setSportsTypes([]);
        } else {
          logger.error('Doctor data fetch', docError);
        }
        return;
      }
      
      if (!docData) {
        logger.warn('Doctor query returned null');
        logger.stateUpdate('specialties', []);
        logger.stateUpdate('sportsTypes', []);
        setSpecialties([]);
        setSportsTypes([]);
        return;
      }
      
      // Parse and validate data
      logger.info('Raw doctor data from DB', docData);
      logger.info('Raw specialties', { 
        value: docData.specialties, 
        type: typeof docData.specialties,
        isArray: Array.isArray(docData.specialties)
      });
      logger.info('Raw sports_types', { 
        value: docData.sports_types, 
        type: typeof docData.sports_types,
        isArray: Array.isArray(docData.sports_types)
      });
      
      // Parse specialties
      let parsedSpecialties = [];
      if (Array.isArray(docData.specialties)) {
        parsedSpecialties = docData.specialties;
        logger.info('Specialties already array', parsedSpecialties);
      } else if (typeof docData.specialties === 'string') {
        try {
          const parsed = JSON.parse(docData.specialties);
          parsedSpecialties = Array.isArray(parsed) ? parsed : [];
          logger.info('Parsed specialties from JSON string', parsedSpecialties);
        } catch (e) {
          logger.error('Failed to parse specialties string', e);
        }
      } else if (docData.specialties && typeof docData.specialties === 'object') {
        parsedSpecialties = Object.values(docData.specialties).filter(v => typeof v === 'string');
        logger.info('Converted specialties object to array', parsedSpecialties);
      }
      
      // Parse sports_types
      let parsedSportsTypes = [];
      if (Array.isArray(docData.sports_types)) {
        parsedSportsTypes = docData.sports_types;
        logger.info('Sports_types already array', parsedSportsTypes);
      } else if (typeof docData.sports_types === 'string') {
        try {
          const parsed = JSON.parse(docData.sports_types);
          parsedSportsTypes = Array.isArray(parsed) ? parsed : [];
          logger.info('Parsed sports_types from JSON string', parsedSportsTypes);
        } catch (e) {
          logger.error('Failed to parse sports_types string', e);
        }
      } else if (docData.sports_types && typeof docData.sports_types === 'object') {
        parsedSportsTypes = Object.values(docData.sports_types).filter(v => typeof v === 'string');
        logger.info('Converted sports_types object to array', parsedSportsTypes);
      }
      
      logger.info('FINAL PARSED DATA', {
        specialties: parsedSpecialties,
        specialtiesCount: parsedSpecialties.length,
        sportsTypes: parsedSportsTypes,
        sportsTypesCount: parsedSportsTypes.length
      });
      
      logger.stateUpdate('specialties', parsedSpecialties);
      logger.stateUpdate('sportsTypes', parsedSportsTypes);
      
      setSpecialties(parsedSpecialties);
      setSportsTypes(parsedSportsTypes);
      
    } catch (err) {
      logger.error('fetchDoctorData exception', err);
    }
  };

  const fetchReviews = async () => {
    setReviewsLoading(true);
    logger.query('reviews', { doctor_id: targetId });
    
    try {
      const { data: revData, error } = await supabase
        .from('reviews')
        .select('*, author:users!author_id(full_name, avatar_url), client:users!client_id(full_name, avatar_url)')
        .eq('doctor_id', targetId)
        .order('created_at', { ascending: false });
        
      if (error) {
        logger.error('Reviews fetch', error);
        throw error;
      }

      logger.response('Reviews', { count: revData?.length || 0 });

      if (revData) {
        setReviews(revData);
        
        const totalReviews = revData.length;
        const avgRating = totalReviews > 0 
          ? revData.reduce((acc, curr) => acc + (curr.rating || 0), 0) / totalReviews 
          : 0;

        logger.info('Calculated ratings', { avgRating, totalReviews });

        setProfile(prev => prev ? { 
          ...prev, 
          average_rating: avgRating, 
          reviews_count: totalReviews 
        } : prev);

        const { error: updateError } = await supabase.from('users').update({
          average_rating: avgRating,
          reviews_count: totalReviews
        }).eq('id', targetId);

        if (updateError) {
          logger.warn('Could not update user average rating', updateError);
        }
      }
    } catch (err) {
      logger.error('fetchReviews', err);
      toast({ title: 'Error', description: 'Failed to load reviews.', variant: 'destructive' });
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !isOwnProfile) return;

    setUploadingAvatar(true);
    logger.info('Uploading avatar', { fileName: file.name });
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);

      const { error: updateError } = await supabase.from('users').update({ avatar_url: publicUrl }).eq('id', currentUser.id);
      if (updateError) throw updateError;

      setProfile(prev => ({ ...prev, avatar_url: publicUrl }));
      logger.response('Avatar upload', 'success');
      toast({ title: 'Success', description: 'Avatar updated' });
    } catch (error) {
      logger.error('handleAvatarUpload', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCertificateUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !isOwnProfile) return;

    setUploadingCert(true);
    logger.info('Uploading certificates', { count: files.length });
    
    try {
      for (const file of files) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}-${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage.from('certificates').upload(filePath, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from('certificates').getPublicUrl(filePath);

        await supabase.from('certificates').insert([{
          doctor_id: currentUser.id,
          file_url: publicUrl,
          file_name: file.name
        }]);
      }
      logger.response('Certificate upload', 'success');
      toast({ title: 'Success', description: 'Certificates uploaded' });
      fetchAllData();
    } catch (error) {
      logger.error('handleCertificateUpload', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setUploadingCert(false);
    }
  };

  const handleDeleteCertificate = async (certId) => {
    try {
      logger.info('Deleting certificate', { certId });
      const { error } = await supabase.from('certificates').delete().eq('id', certId);
      if (error) throw error;
      setCertificates(prev => prev.filter(c => c.id !== certId));
      logger.response('Certificate delete', 'success');
      toast({ title: 'Deleted', description: 'Certificate removed' });
    } catch (error) {
      logger.error('handleDeleteCertificate', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleOpenCertificate = (cert) => {
    setSelectedCertificate(cert);
  };

  const handleCloseCertificatePreview = () => {
    setSelectedCertificate(null);
  };

  const getCertificateExtension = (fileName = '', fileUrl = '') => {
    const source = (fileName || fileUrl || '').toLowerCase();
    const cleanedSource = source.split('?')[0];
    return cleanedSource.includes('.') ? cleanedSource.split('.').pop() : '';
  };

  const isImageCertificate = (cert) => {
    const extension = getCertificateExtension(cert?.file_name, cert?.file_url);
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(extension);
  };

  const isPdfCertificate = (cert) => {
    return getCertificateExtension(cert?.file_name, cert?.file_url) === 'pdf';
  };

  // Log state changes
  useEffect(() => {
    logger.info('Render state', {
      specialties,
      specialtiesCount: specialties?.length || 0,
      sportsTypes,
      sportsTypesCount: sportsTypes?.length || 0,
      hasSpecialties: !!(specialties && specialties.length > 0),
      hasSportsTypes: !!(sportsTypes && sportsTypes.length > 0)
    });
  }, [specialties, sportsTypes]);

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }
  
  if (errorMsg || !profile) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center pt-20">
        <div className="text-center">
          <p className="text-slate-500 font-medium text-lg">{errorMsg || 'Profile not found'}</p>
          <Button onClick={() => navigate('/')} className="mt-4">Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{profile.full_name || 'Provider profile'} · SportMedConnect</title>
        <meta name="description" content={`View ${profile.full_name}'s provider profile, specialties, and reviews.`} />
      </Helmet>

      <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 pt-20">
        <div className="max-w-4xl mx-auto space-y-8 pb-24">
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10 shadow-sm relative">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="flex flex-col items-center space-y-4">
                <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-slate-100 bg-slate-50 flex-shrink-0">
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-slate-400 font-bold">
                      {profile.full_name?.charAt(0) || 'D'}
                    </div>
                  )}
                  {isOwnProfile && (
                    <label className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                      <Upload className="w-8 h-8 text-white" />
                      <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                    </label>
                  )}
                </div>
                <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-bold text-slate-900">{profile.average_rating?.toFixed(1) || '0.0'}</span>
                  <span className="text-slate-500 text-sm">({profile.reviews_count || reviews.length || 0})</span>
                </div>
              </div>

              <div className="flex-1 space-y-6 w-full">
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900">{profile.full_name}</h1>
                    <p className="text-blue-600 font-semibold flex items-center gap-2 mt-1">
                      <Activity className="w-4 h-4" /> {profile.doctor_speciality || 'Medical Service Provider'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {isOwnProfile && (
                      <Button 
                        onClick={() => navigate('/doctor/edit-profile')} 
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm"
                      >
                        <Edit className="w-4 h-4 mr-2" /> Edit profile
                      </Button>
                    )}
                    {isClientViewingDoctor && (
                      <Button 
                        onClick={() => setShowOfferModal(true)} 
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/20"
                      >
                        <Briefcase className="w-4 h-4 mr-2" /> Offer Job
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {isOwnProfile && (
                      <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div className="w-8 h-8 bg-white rounded flex items-center justify-center border border-slate-200">
                          <MapPin className="w-4 h-4 text-slate-500" />
                        </div> 
                        {profile.full_address ? `${profile.full_address}, ${profile.city}, ${profile.country}` : profile.city || 'Location not set'}
                      </div>
                    )}
                    {!isOwnProfile && profile.city && (
                      <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div className="w-8 h-8 bg-white rounded flex items-center justify-center border border-slate-200">
                          <MapPin className="w-4 h-4 text-slate-500" />
                        </div> 
                        {profile.city}, {profile.country || 'Location'}
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="w-8 h-8 bg-white rounded flex items-center justify-center border border-slate-200">
                        <Clock className="w-4 h-4 text-slate-500" />
                      </div> 
                      ${profile.hourly_rate_usd || 0} / hour
                    </div>
                    <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="w-8 h-8 bg-white rounded flex items-center justify-center border border-slate-200">
                        <Mail className="w-4 h-4 text-slate-500" />
                      </div> 
                      {profile.email}
                    </div>
                    <div className="flex items-center gap-3 text-slate-700 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <div className="w-8 h-8 bg-white rounded flex items-center justify-center border border-slate-200">
                        <Phone className="w-4 h-4 text-slate-500" />
                      </div> 
                      {profile.phone || 'Phone not set'}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {specialties && specialties.length > 0 ? (
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Activity className="w-4 h-4" /> Specialties ({specialties.length})
                          </h3>
                          <DoctorSpecialtyBadges specialties={specialties} />
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Activity className="w-4 h-4" /> Specialties
                          </h3>
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
                            <p className="text-slate-500 text-sm italic">No specialties added yet</p>
                            {isOwnProfile && (
                              <Button 
                                onClick={() => navigate('/doctor/edit-profile')} 
                                size="sm"
                                variant="outline"
                                className="mt-2"
                              >
                                Add Specialties
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {sportsTypes && sportsTypes.length > 0 ? (
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Award className="w-4 h-4" /> Sports Experience ({sportsTypes.length})
                          </h3>
                          <DoctorSportsBadges sportsTypes={sportsTypes} />
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Award className="w-4 h-4" /> Sports Experience
                          </h3>
                          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
                            <p className="text-slate-500 text-sm italic">No sports experience added yet</p>
                            {isOwnProfile && (
                              <Button 
                                onClick={() => navigate('/doctor/edit-profile')} 
                                size="sm"
                                variant="outline"
                                className="mt-2"
                              >
                                Add Sports Experience
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {isOwnProfile && (
                    <div className="pt-4 border-t border-slate-100">
                       <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <Bell className="w-4 h-4" /> Preferences
                       </h3>
                       <div className="inline-flex items-center gap-2 bg-slate-50 text-slate-700 font-medium px-4 py-2 rounded-xl border border-slate-200">
                          <MapPin className="w-4 h-4 text-blue-500" />
                          Notification Radius: <strong>{profile.notification_radius_km || 50} km</strong>
                       </div>
                    </div>
                  )}

                  {isOwnProfile && profile.latitude && profile.longitude && (
                    <div>
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <MapPin className="w-4 h-4" /> Main Address
                      </h3>
                      <EventMap 
                        doctorLocation={{
                          lat: profile.latitude,
                          lng: profile.longitude,
                          label: 'Main Address',
                          address: profile.full_address || profile.city || 'Location details not set'
                        }}
                        events={[]} 
                      />
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">About</h3>
                    <p className="text-slate-700 text-[15px] leading-relaxed font-medium bg-slate-50 p-4 rounded-xl border border-slate-100">
                      {profile.bio || 'No biography provided.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-6 h-6 text-blue-600" /> Certificates & Licenses
              </h2>
              {isOwnProfile && (
                <div>
                  <input type="file" multiple className="hidden" ref={certInputRef} onChange={handleCertificateUpload} />
                  <Button onClick={() => certInputRef.current?.click()} size="sm" className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-bold shadow-sm">
                    <Upload className="w-4 h-4 mr-2" /> Upload
                  </Button>
                </div>
              )}
            </div>

            {certificates.length === 0 ? (
              <p className="text-slate-400 text-center py-6 font-medium italic">No certificates uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {certificates.map(cert => (
                  <div key={cert.id} className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center justify-between group shadow-sm transition-all hover:bg-white hover:border-blue-100">
                    <button
                      type="button"
                      onClick={() => handleOpenCertificate(cert)}
                      className="text-[14px] text-left text-blue-600 font-bold hover:underline truncate mr-4 flex-1"
                    >
                      {cert.file_name || 'View Document'}
                    </button>
                    {isOwnProfile && (
                      <button onClick={() => handleDeleteCertificate(cert.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-6 h-6 text-blue-600" /> Client Reviews
              </h2>
              
              {currentUser && !isOwnProfile && (
                <Button 
                  onClick={() => setShowReviewModal(true)} 
                  variant="outline" 
                  className="font-bold gap-2 text-slate-700 border-slate-200 shadow-sm"
                >
                  <Award className="w-4 h-4" /> Leave Review
                </Button>
              )}
            </div>

            {reviewsLoading ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-slate-500 text-sm font-medium">Loading reviews...</p>
              </div>
            ) : (
              <ReviewsList reviews={reviews} />
            )}
          </div>
        </div>

        <OfferJobModal 
          isOpen={showOfferModal} 
          onClose={() => setShowOfferModal(false)} 
          doctor={profile} 
        />

        <ReviewModal 
          isOpen={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          doctorId={profile?.id}
          doctorName={profile?.full_name}
          onReviewSubmitted={fetchReviews}
        />

        <Dialog open={Boolean(selectedCertificate)} onOpenChange={(open) => !open && handleCloseCertificatePreview()}>
          <DialogContent className="max-w-[95vw] md:max-w-4xl bg-white rounded-2xl p-4 md:p-6 max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="text-base md:text-lg font-bold text-slate-900 truncate pr-8">
                {selectedCertificate?.file_name || 'Certificate Preview'}
              </DialogTitle>
            </DialogHeader>

            <div className="mt-2 h-[70vh] max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50">
              {selectedCertificate && isImageCertificate(selectedCertificate) && (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <img
                    src={selectedCertificate.file_url}
                    alt={selectedCertificate.file_name || 'Certificate'}
                    className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                  />
                </div>
              )}

              {selectedCertificate && isPdfCertificate(selectedCertificate) && (
                <iframe
                  src={selectedCertificate.file_url}
                  title={selectedCertificate.file_name || 'Certificate PDF'}
                  className="w-full h-full min-h-[65vh] bg-white"
                />
              )}

              {selectedCertificate && !isImageCertificate(selectedCertificate) && !isPdfCertificate(selectedCertificate) && (
                <div className="w-full h-full min-h-[40vh] flex flex-col items-center justify-center text-center p-6 gap-4">
                  <p className="text-slate-600 text-sm md:text-base">
                    This file type cannot be previewed inside the page.
                  </p>
                  <Button
                    asChild
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    <a href={selectedCertificate.file_url} target="_blank" rel="noreferrer">
                      Open in New Tab
                    </a>
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
};

export default DoctorProfilePage;