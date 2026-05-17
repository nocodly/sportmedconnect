import React, { useState, useEffect, useRef } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { MapPin, Loader2, AlertCircle, Map as MapIcon } from 'lucide-react';
import { COUNTRY_LIST, buildNominatimQuery } from '@/utils/geocodingUtils';
import { useGeocoding } from '@/hooks/useGeocoding';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const pickerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

function LocationPicker({ position, onPositionChange }) {
  const map = useMap();
  
  useEffect(() => {
    if (position?.lat && position?.lon) {
      map.setView([position.lat, position.lon], 14);
    }
  }, [position?.lat, position?.lon, map]);

  useMapEvents({
    click(e) {
      onPositionChange({ lat: e.latlng.lat, lon: e.latlng.lng });
      map.flyTo(e.latlng, map.getZoom());
    }
  });

  return position?.lat && position?.lon ? (
    <Marker position={[position.lat, position.lon]} icon={pickerIcon} />
  ) : null;
}

const LocationFormSection = ({
  countryValue,
  cityValue,
  addressValue,
  latitude,
  longitude,
  onCountryChange,
  onCityChange,
  onAddressChange,
  onCoordinatesResolved
}) => {
  const { searchAddresses, loading, error, suggestions, setSuggestions } = useGeocoding();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [mapReverseError, setMapReverseError] = useState(null);
  const wrapperRef = useRef(null);

  // Handle outside click to close suggestions
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddressInputChange = (e) => {
    const val = e.target.value;
    onAddressChange(val);
    
    if (val.length >= 3) {
      setShowSuggestions(true);
      const query = buildNominatimQuery(cityValue, countryValue, val);
      searchAddresses(query);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };

  const handleSuggestionSelect = (suggestion) => {
    onAddressChange(suggestion.display_name);
    
    // Attempt to extract city if not set or user wants it auto-filled
    if (suggestion.address) {
      const suggestedCity = suggestion.address.city || suggestion.address.town || suggestion.address.village;
      if (suggestedCity && !cityValue) {
        onCityChange(suggestedCity);
      }
      const suggestedCountry = suggestion.address.country;
      if (suggestedCountry && !countryValue) {
        // Try to match with our list
        const match = COUNTRY_LIST.find(c => c.toLowerCase() === suggestedCountry.toLowerCase());
        if (match) onCountryChange(match);
      }
    }

    if (suggestion.lat && suggestion.lon && onCoordinatesResolved) {
      onCoordinatesResolved({
        lat: parseFloat(suggestion.lat),
        lon: parseFloat(suggestion.lon)
      });
    }

    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleMapClick = async (coords) => {
    setMapReverseError(null);
    if (onCoordinatesResolved) {
      onCoordinatesResolved(coords);
    }

    setIsReverseGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lon}&addressdetails=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      
      if (!response.ok) throw new Error('Failed to fetch address from coordinates');
      const data = await response.json();

      if (data && data.address) {
        const { road, pedestrian, suburb, house_number, city, town, village, postcode, country } = data.address;
        
        const streetBase = road || pedestrian || suburb;
        const streetPart = [streetBase, house_number].filter(Boolean).join(' ');
        const cityPart = city || town || village;
        
        // Format: "Street Address, City, Postal Code, Country"
        const addressParts = [
          streetPart || data.display_name?.split(',')[0],
          cityPart,
          postcode,
          country
        ].filter(Boolean);
        
        const formattedAddress = addressParts.join(', ');
        
        if (formattedAddress && onAddressChange) {
          onAddressChange(formattedAddress);
        }
        
        if (cityPart && onCityChange) {
          onCityChange(cityPart);
        }
        
        if (country && onCountryChange) {
          const match = COUNTRY_LIST.find(c => c.toLowerCase() === country.toLowerCase());
          if (match) onCountryChange(match);
        }
      } else {
        setMapReverseError('Could not find a clear address for this location.');
      }
    } catch (err) {
      console.error('Reverse geocoding error:', err);
      setMapReverseError('Failed to fetch address automatically. Please type it in.');
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  return (
    <div className="space-y-6 bg-slate-50 border border-slate-100 p-5 rounded-xl">
      <h3 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2 flex items-center gap-2">
        <MapPin className="w-5 h-5 text-blue-500" /> Location Details
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold">Country *</Label>
          <select
            value={countryValue || ''}
            onChange={(e) => onCountryChange(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg h-10 px-3 font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="" disabled>Select Country</option>
            {COUNTRY_LIST.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label className="text-slate-700 font-semibold">City *</Label>
          <Input
            value={cityValue || ''}
            onChange={(e) => onCityChange(e.target.value)}
            placeholder="e.g. Berlin"
            className="bg-white border-slate-200 text-slate-900"
          />
        </div>
      </div>

      <div className="space-y-2 relative" ref={wrapperRef}>
        <Label className="text-slate-700 font-semibold">Full Address *</Label>
        <div className="relative">
          <Input
            value={addressValue || ''}
            onChange={handleAddressInputChange}
            placeholder="Start typing your address..."
            className="bg-white border-slate-200 text-slate-900 pr-10"
            autoComplete="off"
          />
          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
            </div>
          )}
        </div>

        {error && (
          <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {error}
          </p>
        )}

        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto">
            {suggestions.map((item, idx) => (
              <li
                key={item.place_id || idx}
                onClick={() => handleSuggestionSelect(item)}
                className="px-4 py-3 hover:bg-blue-50 cursor-pointer text-sm text-slate-700 border-b border-slate-100 last:border-0"
              >
                {item.display_name}
              </li>
            ))}
          </ul>
        )}
      </div>
      
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-slate-700 font-semibold flex items-center gap-2">
            <MapIcon className="w-4 h-4 text-slate-400" /> Pinpoint on Map
          </Label>
          {isReverseGeocoding && (
             <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
               <Loader2 className="w-3 h-3 animate-spin" /> Fetching address...
             </div>
          )}
        </div>
        <p className="text-xs text-slate-500 italic mb-2">Click on the map to set the exact event location and auto-fill the address.</p>
        
        {mapReverseError && (
          <p className="text-amber-600 bg-amber-50 border border-amber-100 p-2 rounded-lg text-xs flex items-center gap-1.5 mb-2">
            <AlertCircle className="w-3.5 h-3.5" /> {mapReverseError}
          </p>
        )}

        <div className="h-[250px] w-full rounded-xl overflow-hidden border border-slate-200 z-0 relative">
          <MapContainer 
            center={latitude && longitude ? [latitude, longitude] : [51.505, -0.09]} 
            zoom={latitude && longitude ? 14 : 2} 
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false}
          >
            <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
            <LocationPicker 
              position={{ lat: latitude, lon: longitude }} 
              onPositionChange={handleMapClick} 
            />
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default LocationFormSection;