import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DoctorSpecialtiesAndSports from '@/components/DoctorSpecialtiesAndSports';

const DoctorProfileEditPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    bio: '',
    doctor_speciality: '',
    hourly_rate_usd: '',
    avatar_url: '',
    specialties: [],
    sports_types: []
  });
  
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchFullProfile = async () => {
      if (currentUser?.id) {
        setIsLoading(true);

        try {
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('id', currentUser.id)
            .single();

          if (userError) {
            if (userError.code !== 'PGRST116') throw userError;
          }

          const { data: docData, error: docError } = await supabase
            .from('doctors')
            .select('specialties, sports_types')
            .eq('id', currentUser.id)
            .single();
          
          if (docError && docError.code !== 'PGRST116') {
            throw docError;
          }

          setFormData({
            bio: userData?.bio || '',
            doctor_speciality: userData?.doctor_speciality || '',
            hourly_rate_usd: userData?.hourly_rate_usd || '',
            avatar_url: userData?.avatar_url || '',
            specialties: docData?.specialties || [],
            sports_types: docData?.sports_types || []
          });
        } catch (err) {
          console.error('Error fetching full profile:', err);
          toast({ title: 'Error', description: 'Failed to load profile data', variant: 'destructive' });
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    fetchFullProfile();
  }, [currentUser, toast]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !currentUser) return;

    try {
      setIsSubmitting(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${currentUser.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setFormData(prev => ({ ...prev, avatar_url: publicUrl }));
      toast({ title: 'Avatar uploaded' });
    } catch (error) {
      toast({ title: 'Error uploading avatar', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArrayChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear specific error if fixed
    if (errors[field] && value.length > 0) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    // Validation
    const newErrors = {};
    if (!formData.specialties || formData.specialties.length === 0) {
      newErrors.specialties = "Please select at least 1 specialty.";
    }
    if (!formData.sports_types || formData.sports_types.length === 0) {
      newErrors.sportsTypes = "Please select at least 1 sport type.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({ title: 'Validation Error', description: 'Please complete all required fields.', variant: 'destructive' });
      return;
    }
    
    setErrors({});

    try {
      setIsSubmitting(true);
      
      // Update core user data
      const { error: userError } = await supabase
        .from('users')
        .update({
          bio: formData.bio,
          doctor_speciality: formData.doctor_speciality,
          hourly_rate_usd: parseFloat(formData.hourly_rate_usd) || 0,
          avatar_url: formData.avatar_url,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (userError) throw userError;

      // Update doctors table data using .upsert() or insert fallback
      const { error: doctorUpdateError } = await supabase
        .from('doctors')
        .upsert([{
          id: currentUser.id,
          specialties: formData.specialties,
          sports_types: formData.sports_types
        }]);

      if (doctorUpdateError) throw doctorUpdateError;

      toast({ title: 'Success', description: 'Profile updated successfully' });
      navigate('/dashboard'); 
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 font-medium">Loading profile data...</div>;
  }

  return (
    <>
      <Helmet>
        <title>Edit profile · SportMedConnect</title>
      </Helmet>
      <div className="max-w-3xl mx-auto p-6 md:p-8 pb-24">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-8">Edit provider profile</h1>
          
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-2">
              <Label className="font-bold text-slate-700">Avatar Upload</Label>
              <div className="flex items-center gap-6">
                {formData.avatar_url ? (
                  <img src={formData.avatar_url} alt="avatar" className="w-20 h-20 rounded-full object-cover border-2 border-slate-100" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-2xl border-2 border-slate-200">
                    {currentUser?.full_name?.charAt(0) || 'D'}
                  </div>
                )}
                <Input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={isSubmitting} className="max-w-xs cursor-pointer" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="font-bold text-slate-700">Primary Speciality Title</Label>
                <Input 
                  value={formData.doctor_speciality} 
                  onChange={e => setFormData({...formData, doctor_speciality: e.target.value})} 
                  placeholder="e.g. Senior Sports Therapist"
                />
              </div>

              <div className="space-y-2">
                <Label className="font-bold text-slate-700">Hourly Rate (USD)</Label>
                <Input 
                  type="number" 
                  value={formData.hourly_rate_usd} 
                  onChange={e => setFormData({...formData, hourly_rate_usd: e.target.value})} 
                  placeholder="e.g. 50"
                  min="0"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-bold text-slate-700">Biography</Label>
              <Textarea 
                value={formData.bio} 
                onChange={e => setFormData({...formData, bio: e.target.value})} 
                placeholder="Tell clients about your experience and background..."
                className="min-h-[120px]"
              />
            </div>

            <DoctorSpecialtiesAndSports 
              specialties={formData.specialties}
              sportsTypes={formData.sports_types}
              onChange={handleArrayChange}
              errors={errors}
            />

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard')} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 font-bold px-8">
                {isSubmitting ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default DoctorProfileEditPage;