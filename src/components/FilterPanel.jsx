import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Filter, Loader2, MapPin, Navigation, Edit2, UserCheck } from 'lucide-react';
import LocationFormSection from '@/components/LocationFormSection';
import { validateLocationData } from '@/utils/geocodingUtils';
import { useDebounce } from '@/hooks/useDebounce';

const FilterPanel = ({ filters, setFilters, specialtyCountMap = {}, sportCountMap = {} }) => {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [baseAddressName, setBaseAddressName] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);

  // GPS Override states
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [isUsingGps, setIsUsingGps] = useState(false);

  // Modal states
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [editLocation, setEditLocation] = useState({
    country: '',
    city: '',
    full_address: '',
    latitude: null,
    longitude: null
  });
  const [isSavingLocation, setIsSavingLocation] = useState(false);

  // Location search input override (City)
  const [cityInput, setCityInput] = useState(filters.selectedCity || '');
  const debouncedCityInput = useDebounce(cityInput, 800);
  const [resolvingCity, setResolvingCity] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser?.id) return;
      setProfileLoading(true);
      try {
        const { data, error } = await supabase
          .from('users')
          .select('latitude, longitude, full_address, city, country, doctor_speciality')
          .eq('id', currentUser.id)
          .single();

        if (data && !error) {
          setBaseAddressName(data.full_address || data.city || 'Location not set');
          
          if (!filters.doctorLocation && !isUsingGps) {
             setFilters(prev => ({
              ...prev,
              doctorLocation: data.latitude && data.longitude ? { lat: data.latitude, lng: data.longitude } : null,
              selectedCity: data.city || ''
            }));
            setCityInput(data.city || '');
          }

          setEditLocation({
            country: data.country || '',
            city: data.city || '',
            full_address: data.full_address || '',
            latitude: data.latitude || null,
            longitude: data.longitude || null
          });
        }
      } catch (err) {
        console.error("Error fetching base location:", err);
      } finally {
        setProfileLoading(false);
      }
    };

    fetchProfile();
  }, [currentUser, setFilters, isUsingGps]);

  // Handle City Override Search with debounce
  useEffect(() => {
    const resolveCityToCoords = async () => {
      if (!debouncedCityInput || debouncedCityInput.trim().length < 3) return;
      
      setResolvingCity(true);
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(debouncedCityInput)}&limit=1`);
        const data = await res.json();
        
        if (data && data.length > 0) {
          setFilters(prev => ({
            ...prev,
            selectedCity: debouncedCityInput,
            doctorLocation: { 
              lat: parseFloat(data[0].lat), 
              lng: parseFloat(data[0].lon) 
            }
          }));
        } else {
          setFilters(prev => ({ ...prev, selectedCity: debouncedCityInput }));
        }
      } catch (err) {
        console.error("Failed to geocode city:", err);
      } finally {
        setResolvingCity(false);
      }
    };

    if (debouncedCityInput !== filters.selectedCity && !isUsingGps) {
      resolveCityToCoords();
    }
  }, [debouncedCityInput, filters.selectedCity, setFilters, isUsingGps]);

  const handleClear = useCallback(() => {
    setIsUsingGps(false);
    setCityInput(editLocation.city || '');
    setFilters({ 
      selectedSpecialties: [], 
      selectedSportTypes: [],
      selectedCity: editLocation.city || '',
      showOnlyMatching: false,
      doctorLocation: editLocation.latitude && editLocation.longitude 
        ? { lat: editLocation.latitude, lng: editLocation.longitude } 
        : null
    });
  }, [editLocation, setFilters]);

  const handleRevertLocation = useCallback(() => {
    setIsUsingGps(false);
    setFilters(prev => ({
      ...prev,
      doctorLocation: editLocation.latitude && editLocation.longitude 
        ? { lat: editLocation.latitude, lng: editLocation.longitude } 
        : null
    }));
  }, [editLocation, setFilters]);

  const handleGpsFilter = useCallback(() => {
    if (!navigator.geolocation) {
      toast({ title: 'Error', description: 'Geolocation is not supported by your browser.', variant: 'destructive' });
      return;
    }

    setIsGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setFilters(prev => ({
          ...prev,
          doctorLocation: { lat: latitude, lng: longitude }
        }));
        setIsUsingGps(true);
        setIsGpsLoading(false);
        toast({ title: 'Location Updated', description: 'Filtering by your current GPS coordinates.' });
      },
      (err) => {
        let msg = 'Failed to get location';
        if (err.code === 1) msg = 'Location permission denied';
        toast({ title: 'GPS Error', description: msg, variant: 'destructive' });
        setIsGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [setFilters, toast]);

  const handleSaveNewLocation = async () => {
    const { isValid, errors } = validateLocationData(editLocation.country, editLocation.city, editLocation.full_address);
    if (!isValid) {
      toast({ title: 'Location Error', description: Object.values(errors).join(', '), variant: 'destructive' });
      return;
    }

    setIsSavingLocation(true);
    try {
      const payload = {
        country: editLocation.country,
        city: editLocation.city,
        full_address: editLocation.full_address,
        latitude: editLocation.latitude,
        longitude: editLocation.longitude,
      };

      const { error } = await supabase.from('users').update(payload).eq('id', currentUser.id);
      if (error) throw error;

      setBaseAddressName(editLocation.full_address || editLocation.city);
      setCityInput(editLocation.city);
      setIsUsingGps(false);

      setFilters(prev => ({
        ...prev,
        selectedCity: editLocation.city,
        doctorLocation: editLocation.latitude && editLocation.longitude 
          ? { lat: editLocation.latitude, lng: editLocation.longitude } 
          : prev.doctorLocation
      }));

      toast({ title: 'Success', description: 'Base location updated successfully.' });
      setIsLocationModalOpen(false);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to update location', variant: 'destructive' });
    } finally {
      setIsSavingLocation(false);
    }
  };

  const toggleSpecialty = (specName) => {
    setFilters(prev => {
      const current = prev.selectedSpecialties || [];
      if (current.includes(specName)) return { ...prev, selectedSpecialties: current.filter(s => s !== specName) };
      return { ...prev, selectedSpecialties: [...current, specName] };
    });
  };

  const toggleSportType = (sportName) => {
    setFilters(prev => {
      const current = prev.selectedSportTypes || [];
      if (current.includes(sportName)) return { ...prev, selectedSportTypes: current.filter(s => s !== sportName) };
      return { ...prev, selectedSportTypes: [...current, sportName] };
    });
  };

  const dbSpecialtyOptions = Object.entries(specialtyCountMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const dbSportOptions = Object.entries(sportCountMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const getShortAddress = (addr) => {
    if (!addr) return '';
    return addr.length > 30 ? addr.substring(0, 30) + '...' : addr;
  };

  const FilterContent = () => (
    <div className="space-y-6">
      
      {/* Event Scope Toggle */}
      <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-center justify-between shadow-sm">
        <div className="flex flex-col gap-1">
          <Label htmlFor="scope-toggle" className="text-sm font-bold text-blue-900 flex items-center gap-1.5 cursor-pointer">
            <UserCheck className="w-4 h-4" />
            Only for Me
          </Label>
          <span className="text-[11px] text-blue-600/80 font-medium">Match my specialization</span>
        </div>
        <Switch 
          id="scope-toggle"
          checked={filters.showOnlyMatching || false}
          onCheckedChange={(val) => setFilters(prev => ({ ...prev, showOnlyMatching: val }))}
          className="data-[state=checked]:bg-blue-600"
        />
      </div>

      {/* Location Status */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-slate-800">Your Base Location</p>
            {profileLoading ? (
              <div className="flex items-center gap-2 text-slate-500 text-[12px] mt-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Loading...
              </div>
            ) : (
              <p className="text-slate-600 text-[12px] mt-1 font-medium truncate" title={baseAddressName}>
                {isUsingGps ? <span className="text-amber-600 font-bold">Temporary GPS Location</span> : getShortAddress(baseAddressName)}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setIsLocationModalOpen(true)}
            className="h-8 justify-start px-2 text-xs font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50"
          >
            <Edit2 className="w-3.5 h-3.5 mr-2" /> Change Current Location
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={isUsingGps ? handleRevertLocation : handleGpsFilter}
            disabled={isGpsLoading}
            className={`h-8 justify-start px-2 text-xs font-bold ${isUsingGps ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50' : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50'}`}
          >
            {isGpsLoading ? (
               <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> Getting Location...</>
            ) : isUsingGps ? (
               <><MapPin className="w-3.5 h-3.5 mr-2" /> Revert to Base Location</>
            ) : (
               <><Navigation className="w-3.5 h-3.5 mr-2" /> Filter by Current GPS</>
            )}
          </Button>
        </div>
      </div>

      {/* Location (City) Override */}
      <div>
        <Label className="text-sm font-bold text-slate-800 flex items-center justify-between">
          <span>Search Center (City)</span>
          {resolvingCity && <Loader2 className="w-3 h-3 animate-spin text-blue-500" />}
        </Label>
        <Input 
          className="mt-1.5 font-medium text-slate-900 bg-white" 
          placeholder="e.g. New York" 
          value={cityInput} 
          onChange={e => setCityInput(e.target.value)} 
          disabled={isUsingGps}
        />
        <p className="text-[10px] text-slate-400 mt-1">Updates distance calculations</p>
      </div>

      {/* Specialization Multi-Select */}
      {dbSpecialtyOptions.length > 0 && !filters.showOnlyMatching && (
        <div className="space-y-3 pt-2">
          <Label className="text-sm font-bold text-slate-800">Specialization</Label>
          <div className="max-h-48 overflow-y-auto space-y-2.5 pr-2 custom-scrollbar">
            {dbSpecialtyOptions.map(spec => (
              <div key={spec.name} className="flex items-center justify-between group">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id={`spec-${spec.name}`} 
                    checked={(filters.selectedSpecialties || []).includes(spec.name)}
                    onCheckedChange={() => toggleSpecialty(spec.name)}
                    className="border-slate-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 w-4 h-4"
                  />
                  <Label 
                    htmlFor={`spec-${spec.name}`} 
                    className="text-[13px] font-semibold text-slate-700 cursor-pointer group-hover:text-slate-900 transition-colors"
                  >
                    {spec.name}
                  </Label>
                </div>
                <span className="text-[11px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full border border-slate-200">
                  {spec.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sport Type Multi-Select */}
      {dbSportOptions.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <Label className="text-sm font-bold text-slate-800">Sport Type</Label>
          <div className="max-h-48 overflow-y-auto space-y-2.5 pr-2 custom-scrollbar">
            {dbSportOptions.map(sport => (
              <div key={sport.name} className="flex items-center justify-between group">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id={`sport-${sport.name}`} 
                    checked={(filters.selectedSportTypes || []).includes(sport.name)}
                    onCheckedChange={() => toggleSportType(sport.name)}
                    className="border-slate-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 w-4 h-4"
                  />
                  <Label 
                    htmlFor={`sport-${sport.name}`} 
                    className="text-[13px] font-semibold text-slate-700 cursor-pointer group-hover:text-slate-900 transition-colors"
                  >
                    {sport.name}
                  </Label>
                </div>
                <span className="text-[11px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full border border-slate-200">
                  {sport.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-3 pt-6 border-t border-slate-100">
        <Button variant="outline" className="w-full font-bold text-slate-600 hover:text-slate-900 border-slate-200" onClick={handleClear}>
          Reset Filters
        </Button>
        {isUsingGps && (
          <Button variant="outline" className="w-full font-bold text-amber-600 hover:text-amber-700 border-amber-200 hover:bg-amber-50" onClick={handleRevertLocation}>
            Back to Main Location
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden md:block w-72 p-6 rounded-2xl filter-panel sticky top-24 h-fit border bg-white shadow-sm">
        <div className="flex items-center gap-2 font-black text-lg mb-6 text-slate-900 border-b border-slate-100 pb-4">
          <Filter className="w-5 h-5 text-blue-600" /> Filters
        </div>
        <FilterContent />
      </div>

      <div className="md:hidden mb-4">
        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="outline" className="w-full flex gap-2 font-bold shadow-sm h-12 rounded-xl text-slate-700 border-slate-200 bg-white">
              <Filter className="w-4 h-4 text-blue-600"/> Filter Events
            </Button>
          </DrawerTrigger>
          <DrawerContent className="max-h-[85dvh] overflow-hidden rounded-t-2xl bg-white">
            <div className="px-6 pt-5 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-black text-lg text-slate-900">
                <Filter className="w-5 h-5 text-blue-600" /> Filters
              </div>
            </div>
            <div
              data-vaul-no-drag
              className="overflow-y-auto overscroll-contain touch-pan-y px-6 pb-6 pt-4 max-h-[calc(85dvh-72px)]"
            >
              <FilterContent />
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {/* Location Change Modal */}
      <Dialog open={isLocationModalOpen} onOpenChange={setIsLocationModalOpen}>
        <DialogContent className="sm:max-w-2xl bg-white border-slate-200 p-6 rounded-2xl">
          <DialogHeader className="mb-4 border-b border-slate-100 pb-4">
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" /> Change Base Location
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            <p className="text-sm text-slate-500 mb-2">Update your profile's main address to improve local event recommendations.</p>
            
            <LocationFormSection 
              countryValue={editLocation.country}
              cityValue={editLocation.city}
              addressValue={editLocation.full_address}
              latitude={editLocation.latitude}
              longitude={editLocation.longitude}
              onCountryChange={(v) => setEditLocation(prev => ({...prev, country: v}))}
              onCityChange={(v) => setEditLocation(prev => ({...prev, city: v}))}
              onAddressChange={(v) => setEditLocation(prev => ({...prev, full_address: v}))}
              onCoordinatesResolved={(coords) => {
                setEditLocation(prev => ({
                  ...prev, 
                  latitude: coords.lat, 
                  longitude: coords.lon
                }));
              }}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button 
                variant="outline" 
                onClick={() => setIsLocationModalOpen(false)}
                disabled={isSavingLocation}
                className="font-bold text-slate-600"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSaveNewLocation}
                disabled={isSavingLocation}
                className="font-bold bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSavingLocation ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : 'Save Location'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FilterPanel;