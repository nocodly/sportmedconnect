import React, { useState, useReducer } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Activity, Info, Calendar, Clock } from 'lucide-react';
import { SPORT_TYPES, SPECIALITY_TYPES } from '@/constants/sportTypes';
import LocationFormSection from '@/components/LocationFormSection';
import { validateLocationData } from '@/utils/geocodingUtils';

const initialFormData = {
  sport_type: '',
  required_speciality: '',
  location_name: '',
  date_from: '',
  time_from: '',
  urgency_level: 'normal',
  participants_count: '',
  offered_hourly_rate_usd: '',
  description: '',
  country: '',
  city: '',
  full_address: '',
  latitude: null,
  longitude: null
};

function formReducer(state, action) {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'SET_LOCATION':
      return { 
        ...state, 
        latitude: action.payload.lat, 
        longitude: action.payload.lon 
      };
    default:
      return state;
  }
}

const CreateEventPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, dispatch] = useReducer(formReducer, initialFormData);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!formData.date_from || !formData.time_from) {
      toast({ title: 'Validation Error', description: 'Start Date and Start Time are required.', variant: 'destructive' });
      return;
    }

    const { isValid, errors } = validateLocationData(formData.country, formData.city, formData.full_address);
    if (!isValid) {
      const errorMsg = Object.values(errors).join(', ');
      toast({ title: 'Location Error', description: errorMsg, variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    try {
      const insertPayload = {
        creator_id: currentUser.id,
        sport_type: formData.sport_type,
        required_speciality: formData.required_speciality,
        location_name: formData.location_name,
        country: formData.country,
        city: formData.city,
        full_address: formData.full_address,
        date_from: formData.date_from,
        time_from: formData.time_from,
        urgency_level: formData.urgency_level,
        participants_count: parseInt(formData.participants_count) || 1,
        offered_hourly_rate_usd: parseFloat(formData.offered_hourly_rate_usd) || 0,
        description: formData.description,
        status: 'open'
      };

      if (formData.latitude && formData.longitude) {
        insertPayload.latitude = formData.latitude;
        insertPayload.longitude = formData.longitude;
      }

      // Insert Event
      const { data: newEvent, error: insertError } = await supabase
        .from('events')
        .insert([insertPayload])
        .select()
        .single();

      if (insertError) throw insertError;
      
      toast({ title: 'Success', description: 'Event created successfully!' });
      
      // Navigate immediately after successful creation
      navigate('/my-events');
      
      // Trigger Notification Edge Function
      supabase.functions.invoke('notify-new-event', {
        body: { event: newEvent }
      }).catch(funcErr => {
        console.error("Failed to trigger doctor notifications:", funcErr);
      });

    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    dispatch({ type: 'SET_FIELD', field: e.target.name, value: e.target.value });
  };

  return (
    <div className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-3xl mx-auto pb-24">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-slate-900 mb-2 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><Activity className="text-blue-600" /></div> 
            Create Medical Event
          </h1>
          <p className="text-slate-600 font-medium">Request professional medical coverage for your sports event.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-10">
          
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 md:p-10 space-y-8 shadow-sm">
            <div className="space-y-6">
              <h3 className="text-[14px] font-black text-blue-600 uppercase tracking-widest border-b border-slate-200 pb-3">1. Event Basics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold">Sport Type *</Label>
                  <select 
                    name="sport_type" 
                    value={formData.sport_type} 
                    onChange={handleChange} 
                    required 
                    className="w-full bg-white border border-slate-200 rounded-lg h-12 px-3 font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="" disabled>Select sport type</option>
                    {SPORT_TYPES.map(sport => (
                      <option key={sport} value={sport}>{sport}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold">Required Speciality *</Label>
                  <select 
                    name="required_speciality" 
                    value={formData.required_speciality} 
                    onChange={handleChange} 
                    required 
                    className="w-full bg-white border border-slate-200 rounded-lg h-12 px-3 font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  >
                    <option value="" disabled>Select speciality</option>
                    {SPECIALITY_TYPES.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-[14px] font-black text-blue-600 uppercase tracking-widest border-b border-slate-200 pb-3 flex items-center gap-2">
                2. Schedule
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-400"/> Start Date *</Label>
                  <Input type="date" name="date_from" value={formData.date_from} onChange={handleChange} required className="bg-white border-slate-200 h-12 font-medium" />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400"/> Start Time *</Label>
                  <Input type="time" name="time_from" value={formData.time_from} onChange={handleChange} required className="bg-white border-slate-200 h-12 font-medium" />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-[14px] font-black text-blue-600 uppercase tracking-widest border-b border-slate-200 pb-3">3. Compensation & Staffing</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold flex items-center gap-2">Participants *</Label>
                  <Input type="number" min="1" name="participants_count" value={formData.participants_count} onChange={handleChange} required className="bg-white border-slate-200 h-12 font-medium" />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold flex items-center gap-2">Offered Rate ($/hr) *</Label>
                  <Input type="number" min="0" step="0.01" name="offered_hourly_rate_usd" value={formData.offered_hourly_rate_usd} onChange={handleChange} required className="bg-white border-slate-200 h-12 font-medium" />
                </div>
              </div>
              
              <div className="space-y-3 pt-2">
                <Label className="text-slate-900 font-bold flex items-center gap-2">Urgency Level</Label>
                <RadioGroup 
                  defaultValue="normal" 
                  value={formData.urgency_level}
                  onValueChange={(val) => dispatch({ type: 'SET_FIELD', field: 'urgency_level', value: val })}
                  className="flex gap-10 bg-white p-4 rounded-xl border border-slate-200 w-fit"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="normal" id="normal" className="border-slate-300 text-blue-600" />
                    <Label htmlFor="normal" className="text-slate-700 font-semibold cursor-pointer">Normal</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="urgent" id="urgent" className="border-slate-300 text-red-600" />
                    <Label htmlFor="urgent" className="text-red-600 font-bold cursor-pointer">Urgent</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2 pt-2">
                <Label className="text-slate-900 font-bold">Additional Details</Label>
                <Textarea name="description" value={formData.description} onChange={handleChange} className="bg-white border-slate-200 min-h-[140px] font-medium text-slate-900 placeholder:font-normal" placeholder="Provide details about the event setup, medical equipment provided, etc." />
                <p className="text-[12px] text-slate-500 flex items-center gap-1 mt-1 font-medium"><Info className="w-3 h-3" /> More details help doctors decide faster</p>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-[14px] font-black text-blue-600 uppercase tracking-widest border-b border-slate-200 pb-3">4. Location Setup</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-900 font-bold">Venue Name</Label>
                  <Input 
                    name="location_name" 
                    value={formData.location_name} 
                    onChange={handleChange} 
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
                  onCountryChange={(v) => dispatch({ type: 'SET_FIELD', field: 'country', value: v })}
                  onCityChange={(v) => dispatch({ type: 'SET_FIELD', field: 'city', value: v })}
                  onAddressChange={(v) => dispatch({ type: 'SET_FIELD', field: 'full_address', value: v })}
                  onCoordinatesResolved={(coords) => dispatch({ type: 'SET_LOCATION', payload: coords })}
                />
              </div>
            </div>

          </div>
          
          <div className="flex flex-col md:flex-row justify-end gap-4">
            <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold px-12 h-12 rounded-xl shadow-lg shadow-blue-500/20 order-1 md:order-2">
              {isSubmitting ? 'Creating...' : 'Create event'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigate('/my-events')} className="w-full md:w-auto text-slate-500 font-bold h-12 px-8 order-2 md:order-1">Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateEventPage;