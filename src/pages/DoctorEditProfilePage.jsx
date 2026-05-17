import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Helmet } from 'react-helmet';
import LocationFormSection from '@/components/LocationFormSection';
import { validateLocationData } from '@/utils/geocodingUtils';
import { useRole } from '@/contexts/RoleContext';
import createLogger from '@/utils/debugLogger';

const logger = createLogger('DoctorEditProfilePage');

const SPECIALTIES_LIST = [
  "Sports Medicine", 
  "Physiotherapy", 
  "Orthopedics", 
  "Paramedic", 
  "Massage Therapy", 
  "Rehabilitation", 
  "Nutrition"
];

const SPORTS_LIST = [
  "Football", 
  "Basketball", 
  "Tennis", 
  "Running", 
  "Cycling", 
  "Swimming", 
  "Martial Arts", 
  "Volleyball"
];

const NOTIFICATION_RADII = [5, 25, 50, 100];

const DoctorEditProfilePage = () => {
  const { currentUser } = useAuth();
  const { currentRole } = useRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const prevRoleRef = useRef(currentRole);

  const [formData, setFormData] = useState({
    full_name: '',
    doctor_speciality: '',
    city: '',
    phone: '',
    hourly_rate_usd: '',
    bio: '',
    country: '',
    full_address: '',
    latitude: null,
    longitude: null,
    notification_radius_km: '50'
  });

  const [specialties, setSpecialties] = useState([]);
  const [sportsTypes, setSportsTypes] = useState([]);

  useEffect(() => {
    logger.mount();
    logger.info('Initial state', { 
      currentUserId: currentUser?.id, 
      currentRole 
    });
  }, []);

  useEffect(() => {
    if (prevRoleRef.current !== currentRole) {
      logger.roleChange(prevRoleRef.current, currentRole);
      prevRoleRef.current = currentRole;
    }
  }, [currentRole]);

  useEffect(() => {
    if (!currentUser?.id) {
      logger.warn('No currentUser.id available');
      return;
    }
    
    if (currentRole !== 'doctor') {
      logger.warn('User is not in doctor role, skipping fetch');
      return;
    }
    
    fetchProfileData();
  }, [currentUser?.id, currentRole]);

  const fetchProfileData = async () => {
    logger.divider('FETCH PROFILE DATA');
    logger.info('Fetching for user ID', currentUser.id);
    logger.stateUpdate('isLoading', true);
    
    setIsLoading(true);
    setErrorMsg(null);

    try {
      // STEP 1: Fetch user data
      logger.query('users', { id: currentUser.id, operation: 'fetch user profile' });
      
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (userError) {
        logger.error('User data fetch', userError);
        if (userError.code === 'PGRST116') {
           setErrorMsg('User profile not found.');
           return;
        }
        throw userError;
      }

      logger.response('User data', userData);

      if (userData) {
        const newFormData = {
          full_name: userData.full_name || '',
          doctor_speciality: userData.doctor_speciality || '',
          city: userData.city || '',
          phone: userData.phone || '',
          hourly_rate_usd: userData.hourly_rate_usd || '',
          bio: userData.bio || '',
          country: userData.country || '',
          full_address: userData.full_address || '',
          latitude: userData.latitude || null,
          longitude: userData.longitude || null,
          notification_radius_km: userData.notification_radius_km?.toString() || '50'
        };
        
        logger.stateUpdate('formData', newFormData);
        setFormData(newFormData);
      }

      // STEP 2: Fetch doctor-specific data
      await fetchDoctorData();
      
      logger.divider('FETCH PROFILE DATA COMPLETE');

    } catch (error) {
      logger.error('fetchProfileData', error);
      setErrorMsg('Failed to load profile data.');
      toast({ title: 'Error', description: 'Failed to load profile data.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
      logger.stateUpdate('isLoading', false);
    }
  };

  const fetchDoctorData = async () => {
    logger.divider('FETCH DOCTOR DATA');
    logger.query('doctors', { 
      id: currentUser.id, 
      fields: ['specialties', 'sports_types'],
      operation: 'fetch doctor-specific data'
    });
    
    try {
      const { data: doctorData, error: doctorError } = await supabase
        .from('doctors')
        .select('specialties, sports_types')
        .eq('id', currentUser.id)
        .maybeSingle();

      logger.response('Doctor query', { data: doctorData, error: doctorError });

      if (doctorError) {
        if (doctorError.code === 'PGRST116') {
          logger.warn('No doctor record found (PGRST116)');
          logger.stateUpdate('specialties', []);
          logger.stateUpdate('sportsTypes', []);
          setSpecialties([]);
          setSportsTypes([]);
        } else {
          logger.error('Doctor data fetch', doctorError);
        }
        return;
      }
      
      if (!doctorData) {
        logger.warn('Doctor query returned null');
        logger.stateUpdate('specialties', []);
        logger.stateUpdate('sportsTypes', []);
        setSpecialties([]);
        setSportsTypes([]);
        return;
      }

      logger.info('Raw doctor data from DB', doctorData);
      logger.info('Raw specialties', {
        value: doctorData.specialties,
        type: typeof doctorData.specialties,
        isArray: Array.isArray(doctorData.specialties)
      });
      logger.info('Raw sports_types', {
        value: doctorData.sports_types,
        type: typeof doctorData.sports_types,
        isArray: Array.isArray(doctorData.sports_types)
      });

      const fetchedSpecialties = Array.isArray(doctorData.specialties) ? doctorData.specialties : [];
      const fetchedSportsTypes = Array.isArray(doctorData.sports_types) ? doctorData.sports_types : [];
      
      logger.info('FINAL PARSED DATA', {
        specialties: fetchedSpecialties,
        specialtiesCount: fetchedSpecialties.length,
        sportsTypes: fetchedSportsTypes,
        sportsTypesCount: fetchedSportsTypes.length
      });
      
      logger.stateUpdate('specialties', fetchedSpecialties);
      logger.stateUpdate('sportsTypes', fetchedSportsTypes);
      
      setSpecialties(fetchedSpecialties);
      setSportsTypes(fetchedSportsTypes);
      
    } catch (err) {
      logger.error('fetchDoctorData exception', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSpecialtyChange = (specialty, checked) => {
    logger.info('Specialty checkbox toggled', { specialty, checked });
    
    const updatedSpecialties = checked 
      ? [...specialties, specialty] 
      : specialties.filter(s => s !== specialty);
    
    logger.stateUpdate('specialties', updatedSpecialties);
    setSpecialties(updatedSpecialties);
  };

  const handleSportChange = (sport, checked) => {
    logger.info('Sport checkbox toggled', { sport, checked });
    
    const updatedSports = checked 
      ? [...sportsTypes, sport] 
      : sportsTypes.filter(s => s !== sport);
    
    logger.stateUpdate('sportsTypes', updatedSports);
    setSportsTypes(updatedSports);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    logger.divider('FORM SUBMISSION START');
    logger.info('Current form state', {
      specialties,
      specialtiesCount: specialties.length,
      sportsTypes,
      sportsTypesCount: sportsTypes.length
    });

    // Validation
    if (specialties.length === 0) {
      logger.warn('Validation failed: No specialties selected');
      toast({ title: 'Validation Error', description: 'Please select at least 1 specialty.', variant: 'destructive' });
      return;
    }
    if (sportsTypes.length === 0) {
      logger.warn('Validation failed: No sports types selected');
      toast({ title: 'Validation Error', description: 'Please select at least 1 sport type.', variant: 'destructive' });
      return;
    }

    const { isValid, errors } = validateLocationData(formData.country, formData.city, formData.full_address);
    if (!isValid) {
      const errorMsg = Object.values(errors).join(', ');
      logger.warn('Validation failed: Location data invalid', errors);
      toast({ title: 'Location Error', description: errorMsg, variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    logger.stateUpdate('isSubmitting', true);

    try {
      // Update users table
      const updatePayload = {
        full_name: formData.full_name,
        doctor_speciality: formData.doctor_speciality,
        city: formData.city,
        phone: formData.phone,
        hourly_rate_usd: formData.hourly_rate_usd ? parseFloat(formData.hourly_rate_usd) : 0,
        bio: formData.bio,
        country: formData.country,
        full_address: formData.full_address,
        notification_radius_km: parseInt(formData.notification_radius_km) || 50,
        updated_at: new Date().toISOString()
      };

      if (formData.latitude && formData.longitude) {
        updatePayload.latitude = formData.latitude;
        updatePayload.longitude = formData.longitude;
      }

      logger.query('users', { id: currentUser.id, operation: 'update', payload: updatePayload });

      const { error: userUpdateError } = await supabase
        .from('users')
        .update(updatePayload)
        .eq('id', currentUser.id);

      if (userUpdateError) {
        logger.error('Users table update', userUpdateError);
        throw userUpdateError;
      }

      logger.response('Users table update', 'success');

      // Update doctors table
      const doctorPayload = {
        id: currentUser.id,
        specialties: specialties,
        sports_types: sportsTypes
      };

      logger.query('doctors', { 
        id: currentUser.id, 
        operation: 'upsert',
        payload: doctorPayload
      });

      const { data: doctorData, error: doctorUpdateError } = await supabase
        .from('doctors')
        .upsert(doctorPayload, {
          onConflict: 'id',
          returning: 'representation'
        });

      if (doctorUpdateError) {
        logger.error('Doctors table upsert', doctorUpdateError);
        throw doctorUpdateError;
      }

      logger.response('Doctors table upsert', doctorData);

      toast({ title: 'Success', description: 'Profile updated successfully!' });
      
      logger.divider('FORM SUBMISSION COMPLETE');
      navigate('/profile');

    } catch (error) {
      logger.error('handleSubmit', error);
      toast({ title: 'Error', description: error.message || 'Failed to update profile.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
      logger.stateUpdate('isSubmitting', false);
    }
  };

  useEffect(() => {
    logger.info('Render state', {
      specialties,
      specialtiesCount: specialties?.length || 0,
      sportsTypes,
      sportsTypesCount: sportsTypes?.length || 0
    });
  }, [specialties, sportsTypes]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Loading profile data...</p>
        </div>
      </div>
    );
  }
  
  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center pt-20">
        <div className="text-center">
          <p className="text-red-500 font-medium text-lg mb-4">{errorMsg}</p>
          <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Edit profile · SportMedConnect</title>
        <meta name="description" content="Edit your provider profile information." />
      </Helmet>
      <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 pt-24">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-8">Edit profile</h1>
          
          <form onSubmit={handleSubmit} className="space-y-10">
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-2">Basic Info</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="full_name" className="text-slate-700 font-semibold">Full name</Label>
                  <Input 
                    id="full_name" 
                    name="full_name" 
                    value={formData.full_name} 
                    onChange={handleInputChange} 
                    placeholder="e.g. Dr. Jane Smith"
                    className="bg-white border-slate-200 text-slate-900" 
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="doctor_speciality" className="text-slate-700 font-semibold">Primary title</Label>
                  <Input 
                    id="doctor_speciality" 
                    name="doctor_speciality" 
                    value={formData.doctor_speciality} 
                    onChange={handleInputChange} 
                    placeholder="e.g. Senior Sports Therapist"
                    className="bg-white border-slate-200 text-slate-900" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-slate-700 font-semibold">Phone</Label>
                  <Input 
                    id="phone" 
                    name="phone" 
                    value={formData.phone} 
                    onChange={handleInputChange} 
                    placeholder="e.g. +1 234 567 890"
                    className="bg-white border-slate-200 text-slate-900" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hourly_rate_usd" className="text-slate-700 font-semibold">Hourly rate (USD)</Label>
                  <Input 
                    id="hourly_rate_usd" 
                    name="hourly_rate_usd" 
                    type="number"
                    min="0"
                    value={formData.hourly_rate_usd} 
                    onChange={handleInputChange} 
                    placeholder="e.g. 50"
                    className="bg-white border-slate-200 text-slate-900" 
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="bio" className="text-slate-700 font-semibold">About</Label>
                  <Textarea 
                    id="bio" 
                    name="bio" 
                    value={formData.bio} 
                    onChange={handleInputChange} 
                    placeholder="Tell clients about your experience and background..."
                    className="bg-white border-slate-200 text-slate-900 min-h-[120px]" 
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-2">Specialties</h2>
                <p className="text-sm text-slate-500 mt-2">Select all that apply (at least one required)</p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {SPECIALTIES_LIST.map(spec => (
                  <div key={spec} className="flex items-center space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
                    <Checkbox 
                      id={`spec-${spec}`} 
                      checked={specialties.includes(spec)} 
                      onCheckedChange={(checked) => handleSpecialtyChange(spec, checked)} 
                    />
                    <Label htmlFor={`spec-${spec}`} className="text-slate-800 cursor-pointer font-medium leading-none">
                      {spec}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-2">Sports Types</h2>
                <p className="text-sm text-slate-500 mt-2">Select sports you have experience with (at least one required)</p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {SPORTS_LIST.map(sport => (
                  <div key={sport} className="flex items-center space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
                    <Checkbox 
                      id={`sport-${sport}`} 
                      checked={sportsTypes.includes(sport)} 
                      onCheckedChange={(checked) => handleSportChange(sport, checked)} 
                    />
                    <Label htmlFor={`sport-${sport}`} className="text-slate-800 cursor-pointer font-medium leading-none">
                      {sport}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-8">
              <LocationFormSection 
                countryValue={formData.country}
                cityValue={formData.city}
                addressValue={formData.full_address}
                latitude={formData.latitude}
                longitude={formData.longitude}
                onCountryChange={(v) => setFormData(prev => ({...prev, country: v}))}
                onCityChange={(v) => setFormData(prev => ({...prev, city: v}))}
                onAddressChange={(v) => setFormData(prev => ({...prev, full_address: v}))}
                onCoordinatesResolved={(coords) => {
                  setFormData(prev => ({
                    ...prev, 
                    latitude: coords.lat, 
                    longitude: coords.lon
                  }));
                }}
              />

              <div className="bg-slate-50 border border-slate-100 p-5 rounded-xl space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Notification Radius</h3>
                  <p className="text-sm text-slate-500 mt-2">Get notified about new events within this distance from your set location.</p>
                </div>
                
                <RadioGroup 
                  value={formData.notification_radius_km} 
                  onValueChange={(val) => setFormData(prev => ({...prev, notification_radius_km: val}))}
                  className="flex flex-wrap gap-6 mt-4"
                >
                  {NOTIFICATION_RADII.map((radius) => (
                    <div key={radius} className="flex items-center space-x-2">
                      <RadioGroupItem value={radius.toString()} id={`radius-${radius}`} className="border-slate-300 text-blue-600" />
                      <Label htmlFor={`radius-${radius}`} className="text-slate-700 font-semibold cursor-pointer">
                        {radius} km
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-end gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => navigate('/profile')} 
                disabled={isSubmitting}
                className="text-slate-600 border-slate-300 font-bold"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting} 
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 shadow-sm"
              >
                {isSubmitting ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default DoctorEditProfilePage;