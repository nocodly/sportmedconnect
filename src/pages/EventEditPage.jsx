import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useParams } from 'react-router-dom';
import { MapPin, Calendar, Clock, Users, DollarSign, Activity, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { supabase } from '@/lib/supabaseClient';
import LocationFormSection from '@/components/LocationFormSection';
import { validateLocationData } from '@/utils/geocodingUtils';
import { SPORT_TYPES, SPECIALITY_TYPES } from '@/constants/sportTypes';

const EventEditPage = () => {
  const { eventId } = useParams();
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    sport_type: '',
    required_speciality: '',
    offered_hourly_rate_usd: '',
    date_from: '',
    time_from: '',
    time_to: '',
    urgency_level: 'normal',
    participants_count: '',
    description: '',
    location_name: '',
    country: '',
    city: '',
    full_address: '',
    latitude: null,
    longitude: null
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchEventData = async () => {
      try {
        const { data: event, error } = await supabase
          .from('events')
          .select('*')
          .eq('id', eventId)
          .single();

        if (error) throw error;

        if (!event || event.creator_id !== currentUser?.id) {
          toast({ title: 'Error', description: 'Event not found or unauthorized.', variant: 'destructive' });
          navigate('/my-events');
          return;
        }

        setFormData({
          sport_type: event.sport_type || '',
          required_speciality: event.required_speciality || '',
          offered_hourly_rate_usd: event.offered_hourly_rate_usd || '',
          date_from: event.date_from || '',
          time_from: event.time_from || '',
          time_to: event.time_to || '',
          urgency_level: event.urgency_level || 'normal',
          participants_count: event.participants_count || '',
          description: event.description || '',
          location_name: event.location_name || '',
          country: event.country || '',
          city: event.city || '',
          full_address: event.full_address || '',
          latitude: event.latitude || null,
          longitude: event.longitude || null
        });
      } catch (err) {
        console.error(err);
        toast({ title: 'Error', description: 'Failed to load event data', variant: 'destructive' });
      } finally {
        setIsLoading(false);
      }
    };

    if (currentUser) {
      fetchEventData();
    }
  }, [eventId, currentUser, navigate, toast]);

  const validate = () => {
    const newErrors = {};
    if (!formData.sport_type) newErrors.sport_type = 'Sport type is required';
    if (!formData.required_speciality) newErrors.required_speciality = 'Specialty is required';
    if (!formData.offered_hourly_rate_usd || parseFloat(formData.offered_hourly_rate_usd) <= 0) newErrors.offered_hourly_rate_usd = 'Enter a valid amount';
    if (!formData.date_from) newErrors.date_from = 'Start Date is required';
    if (!formData.time_from) newErrors.time_from = 'Start time is required';
    if (!formData.time_to) newErrors.time_to = 'End time is required';
    if (!formData.participants_count || parseInt(formData.participants_count) <= 0) newErrors.participants_count = 'Enter valid count';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast({ title: 'Validation Error', description: 'Please fill in all required fields correctly.', variant: 'destructive' });
      return;
    }

    const { isValid, errors: locErrors } = validateLocationData(formData.country, formData.city, formData.full_address);
    if (!isValid) {
      toast({ title: 'Location Error', description: Object.values(locErrors).join(', '), variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    try {
      const updatePayload = {
        sport_type: formData.sport_type,
        required_speciality: formData.required_speciality,
        offered_hourly_rate_usd: parseFloat(formData.offered_hourly_rate_usd),
        date_from: formData.date_from,
        time_from: formData.time_from,
        time_to: formData.time_to,
        urgency_level: formData.urgency_level,
        participants_count: parseInt(formData.participants_count),
        description: formData.description,
        location_name: formData.location_name,
        country: formData.country,
        city: formData.city,
        full_address: formData.full_address
      };

      if (formData.latitude && formData.longitude) {
        updatePayload.latitude = formData.latitude;
        updatePayload.longitude = formData.longitude;
      }

      const { error } = await supabase
        .from('events')
        .update(updatePayload)
        .eq('id', eventId);

      if (error) throw error;

      toast({ title: 'Success', description: 'Event updated successfully!' });
      navigate('/my-events');
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update event.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading...</div>;

  return (
    <>
      <Helmet>
        <title>Edit event · SportMedConnect</title>
      </Helmet>

      <div className="max-w-3xl mx-auto px-4 md:px-6 lg:px-8 py-8 md:py-16 pb-24 md:pb-16">
        <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-bold text-[#1f2937] mb-6 md:mb-8">Edit Event</h1>

        <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
          
          <div className="bg-[#ffffff] border border-[rgba(0,0,0,0.08)] rounded-[12px] md:rounded-[16px] p-5 md:p-8 shadow-[0_4px_6px_rgba(0,0,0,0.07)] space-y-5 md:space-y-6">
            <h2 className="text-[18px] font-semibold text-[#1f2937] border-b border-[rgba(0,0,0,0.08)] pb-3 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-500" /> Sport & Compensation
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Sport Type *</Label>
                <select
                  value={formData.sport_type}
                  onChange={(e) => handleChange('sport_type', e.target.value)}
                  className={`w-full bg-white border border-slate-200 rounded-lg h-10 px-3 font-medium text-slate-900 ${errors.sport_type ? 'border-red-500 focus:ring-red-100' : ''}`}
                >
                  <option value="" disabled>Select sport...</option>
                  {SPORT_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.sport_type && <p className="text-[12px] text-red-600 font-medium">{errors.sport_type}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Required Medical Specialty *</Label>
                <select
                  value={formData.required_speciality}
                  onChange={(e) => handleChange('required_speciality', e.target.value)}
                  className={`w-full bg-white border border-slate-200 rounded-lg h-10 px-3 font-medium text-slate-900 ${errors.required_speciality ? 'border-red-500 focus:ring-red-100' : ''}`}
                >
                  <option value="" disabled>Select specialty...</option>
                  {SPECIALITY_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.required_speciality && <p className="text-[12px] text-red-600 font-medium">{errors.required_speciality}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Hourly Rate ($) *</Label>
                <div className="relative flex items-center">
                  <DollarSign className="absolute left-3 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af]" />
                  <Input
                    type="number"
                    value={formData.offered_hourly_rate_usd}
                    onChange={(e) => handleChange('offered_hourly_rate_usd', e.target.value)}
                    className={`pl-9 md:pl-10 text-gray-900 bg-white border-slate-200 ${errors.offered_hourly_rate_usd ? 'border-red-500 focus-visible:ring-red-100' : ''}`}
                    placeholder="e.g. 50"
                  />
                </div>
                {errors.offered_hourly_rate_usd && <p className="text-[12px] text-red-600 font-medium">{errors.offered_hourly_rate_usd}</p>}
              </div>
              
              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Participants Count *</Label>
                <div className="relative flex items-center">
                  <Users className="absolute left-3 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af]" />
                  <Input
                    type="number"
                    value={formData.participants_count}
                    onChange={(e) => handleChange('participants_count', e.target.value)}
                    className={`pl-9 md:pl-10 text-gray-900 bg-white border-slate-200 ${errors.participants_count ? 'border-red-500 focus-visible:ring-red-100' : ''}`}
                    placeholder="e.g. 15"
                  />
                </div>
                {errors.participants_count && <p className="text-[12px] text-red-600 font-medium">{errors.participants_count}</p>}
              </div>
            </div>
          </div>

          <div className="bg-[#ffffff] border border-[rgba(0,0,0,0.08)] rounded-[12px] md:rounded-[16px] p-5 md:p-8 shadow-[0_4px_6px_rgba(0,0,0,0.07)] space-y-5 md:space-y-6">
            <h2 className="text-[18px] font-semibold text-[#1f2937] border-b border-[rgba(0,0,0,0.08)] pb-3 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" /> Date & Time
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Event Date *</Label>
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af]" />
                  <Input
                    type="date"
                    value={formData.date_from}
                    onChange={(e) => handleChange('date_from', e.target.value)}
                    className={`pl-9 md:pl-10 text-gray-900 bg-white border-slate-200 ${errors.date_from ? 'border-red-500 focus-visible:ring-red-100' : ''}`}
                  />
                </div>
                {errors.date_from && <p className="text-[12px] text-red-600 font-medium">{errors.date_from}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Start Time *</Label>
                <div className="relative flex items-center">
                  <Clock className="absolute left-3 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af]" />
                  <Input
                    type="time"
                    value={formData.time_from}
                    onChange={(e) => handleChange('time_from', e.target.value)}
                    className={`pl-9 md:pl-10 text-gray-900 bg-white border-slate-200 ${errors.time_from ? 'border-red-500 focus-visible:ring-red-100' : ''}`}
                  />
                </div>
                {errors.time_from && <p className="text-[12px] text-red-600 font-medium">{errors.time_from}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">End Time *</Label>
                <div className="relative flex items-center">
                  <Clock className="absolute left-3 w-4 h-4 md:w-5 md:h-5 text-[#9ca3af]" />
                  <Input
                    type="time"
                    value={formData.time_to}
                    onChange={(e) => handleChange('time_to', e.target.value)}
                    className={`pl-9 md:pl-10 text-gray-900 bg-white border-slate-200 ${errors.time_to ? 'border-red-500 focus-visible:ring-red-100' : ''}`}
                  />
                </div>
                {errors.time_to && <p className="text-[12px] text-red-600 font-medium">{errors.time_to}</p>}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Urgency Level</Label>
              <div className="bg-[#f9fafb] p-4 rounded-xl border border-[rgba(0,0,0,0.04)]">
                <RadioGroup 
                  value={formData.urgency_level} 
                  onValueChange={(val) => handleChange('urgency_level', val)}
                  className="flex flex-col sm:flex-row gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="normal" id="normal_edit" />
                    <Label htmlFor="normal_edit" className="cursor-pointer font-medium text-gray-700">Normal (Standard timeframe)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="urgent" id="urgent_edit" />
                    <Label htmlFor="urgent_edit" className="cursor-pointer font-medium text-red-600 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> Urgent (Need ASAP)
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Notes (Optional)</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Any additional details for the doctor..."
                className="min-h-[120px] text-gray-900 bg-white border-slate-200"
              />
            </div>
          </div>
          
          <div className="bg-[#ffffff] border border-[rgba(0,0,0,0.08)] rounded-[12px] md:rounded-[16px] p-5 md:p-8 shadow-[0_4px_6px_rgba(0,0,0,0.07)] space-y-5 md:space-y-6">
             <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[#4b5563] text-[13px] md:text-[14px] font-medium">Venue Name *</Label>
                  <Input 
                    name="location_name" 
                    value={formData.location_name} 
                    onChange={(e) => handleChange('location_name', e.target.value)} 
                    className="bg-white border-slate-200 h-12 font-medium" 
                    placeholder="e.g. Central Stadium" 
                  />
                </div>
                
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
              </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 md:gap-4">
            <Button type="submit" className="flex-1 order-1 sm:order-none" disabled={isSubmitting}>
              {isSubmitting ? 'Updating...' : 'Update Event'}
            </Button>
            <Button type="button" variant="secondary" className="flex-1 order-2 sm:order-none" onClick={() => navigate(-1)} disabled={isSubmitting}>
              Cancel
            </Button>
          </div>

        </form>
      </div>
    </>
  );
};

export default EventEditPage;