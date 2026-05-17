import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, MapPin, Phone, Mail, Shield } from 'lucide-react';
import LocationFormSection from '@/components/LocationFormSection';
import { validateLocationData } from '@/utils/geocodingUtils';

const ClientProfilePage = () => {
  const { currentUser, checkAuthOnMount, logout } = useAuth();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    city: '',
    country: '',
    full_address: '',
    latitude: null,
    longitude: null
  });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '' });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (currentUser?.id) {
        setIsLoading(true);
        setErrorMsg(null);
        try {
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', currentUser.id)
            .single();

          if (error) {
            if (error.code === 'PGRST116') {
              setErrorMsg('Profile not found.');
              setProfile(null);
              return;
            }
            throw error;
          }

          if (data) {
            setProfile(data);
            setFormData({
              full_name: data.full_name || '',
              phone: data.phone || '',
              city: data.city || '',
              country: data.country || '',
              full_address: data.full_address || '',
              latitude: data.latitude || null,
              longitude: data.longitude || null
            });
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setErrorMsg('Failed to load profile data');
          toast({ title: 'Error', description: 'Failed to load profile data', variant: 'destructive' });
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    fetchProfileData();
  }, [currentUser, toast]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSaveProfile = async () => {
    const { isValid, errors } = validateLocationData(formData.country, formData.city, formData.full_address);
    if (!isValid && (formData.country || formData.city || formData.full_address)) {
      const errorMsg = Object.values(errors).join(', ');
      toast({ title: 'Location Error', description: errorMsg, variant: 'destructive' });
      return;
    }

    try {
      const updatePayload = {
        full_name: formData.full_name,
        city: formData.city,
        phone: formData.phone,
        country: formData.country,
        full_address: formData.full_address
      };

      if (formData.latitude && formData.longitude) {
        updatePayload.latitude = formData.latitude;
        updatePayload.longitude = formData.longitude;
      }

      const { error } = await supabase.from('users').update(updatePayload).eq('id', currentUser.id);

      if (error) throw error;

      if (passwordForm.newPassword) {
        const { error: passErr } = await supabase.auth.updateUser({ password: passwordForm.newPassword });
        if (passErr) throw passErr;
        setPasswordForm({ newPassword: '' });
      }
      
      toast({ title: 'Success', description: 'Profile updated successfully' });
      setIsEditing(false);
      setProfile({...profile, ...updatePayload});
      await checkAuthOnMount();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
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
      toast({ title: 'Success', description: 'Avatar updated' });
      await checkAuthOnMount();
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500 font-medium">Loading profile...</div>;
  if (errorMsg || !profile) return <div className="p-8 text-center text-slate-500 font-medium">{errorMsg || 'Profile not found'}</div>;

  return (
    <div className="min-h-screen bg-white p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-8 pb-24">
        
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row gap-8 md:gap-10 items-center md:items-start">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-slate-100 bg-slate-50 flex-shrink-0">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl text-slate-400 font-bold bg-slate-50">
                    {profile.full_name?.charAt(0)}
                  </div>
                )}
                <label className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                  <Upload className="w-8 h-8 text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} />
                </label>
              </div>
            </div>

            <div className="flex-1 space-y-6 md:space-y-8 w-full text-center md:text-left">
              <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-4">
                <div className="flex flex-col items-center md:items-start">
                  <h1 className="text-2xl md:text-3xl font-black text-slate-900">{profile.full_name}</h1>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="bg-blue-50 text-blue-600 font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded border border-blue-100">Organizer account</span>
                  </div>
                </div>
                {!isEditing && (
                  <Button onClick={() => setIsEditing(true)} variant="outline" className="w-full md:w-auto border-blue-600 text-blue-600 hover:bg-blue-50 font-bold h-11 px-6">
                    Edit Profile
                  </Button>
                )}
              </div>

              {isEditing ? (
                <div className="bg-slate-50 p-6 md:p-8 rounded-2xl border border-slate-200 space-y-6 text-left">
                  <div className="space-y-2">
                    <Label className="text-slate-900 font-bold">Full Name</Label>
                    <Input name="full_name" value={formData.full_name || ''} onChange={handleInputChange} className="bg-white border-slate-200 h-12 text-slate-900 font-medium" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-slate-900 font-bold">Phone</Label>
                    <Input name="phone" value={formData.phone || ''} onChange={handleInputChange} className="bg-white border-slate-200 h-12 text-slate-900 font-medium" />
                  </div>

                  <LocationFormSection 
                    countryValue={formData.country}
                    cityValue={formData.city}
                    addressValue={formData.full_address}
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

                  <div className="pt-4 border-t border-slate-200">
                    <Label className="text-slate-900 font-bold flex items-center gap-2 mb-3"><Shield className="w-4 h-4 text-slate-400" /> New Password</Label>
                    <Input type="password" name="newPassword" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({newPassword: e.target.value})} className="bg-white border-slate-200 h-12 text-slate-900" placeholder="Leave blank to keep current" />
                  </div>
                  <div className="flex flex-col md:flex-row justify-end gap-3 pt-4">
                    <Button variant="ghost" onClick={() => { setIsEditing(false); setFormData({
                        full_name: profile.full_name,
                        phone: profile.phone,
                        city: profile.city,
                        country: profile.country,
                        full_address: profile.full_address,
                        latitude: profile.latitude,
                        longitude: profile.longitude
                    }); }} className="text-slate-500 font-bold order-2 md:order-1 h-12">Cancel</Button>
                    <Button onClick={handleSaveProfile} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-10 h-12 rounded-xl shadow-sm order-1 md:order-2">Save Changes</Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                  <div className="space-y-5">
                    <div className="flex items-center gap-4 text-slate-700 font-semibold group">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 flex-shrink-0 transition-colors group-hover:bg-slate-100"><MapPin className="w-5 h-5 text-slate-400" /></div> 
                      <span className="truncate">{profile.full_address ? `${profile.full_address}, ${profile.city}, ${profile.country}` : profile.city || 'Location not set'}</span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-700 font-semibold group">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 flex-shrink-0 transition-colors group-hover:bg-slate-100"><Mail className="w-5 h-5 text-slate-400" /></div> {profile.email}
                    </div>
                    <div className="flex items-center gap-4 text-slate-700 font-semibold group">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 flex-shrink-0 transition-colors group-hover:bg-slate-100"><Phone className="w-5 h-5 text-slate-400" /></div> {profile.phone || 'Phone not set'}
                    </div>
                  </div>
                  <div className="flex items-end justify-center md:justify-end">
                    <Button variant="outline" onClick={logout} className="w-full md:w-auto text-red-600 border-red-100 hover:bg-red-50 hover:text-red-700 font-bold h-12 px-8 rounded-xl">
                      Logout Account
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientProfilePage;