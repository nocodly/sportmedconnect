import { useState, useEffect } from 'react';

export function useGeolocation() {
  const [state, setState] = useState({
    latitude: null,
    longitude: null,
    city: '',
    loading: true,
    error: null
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState(s => ({ ...s, loading: false, error: 'Geolocation is not supported by your browser.' }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
            { headers: { 'Accept-Language': 'en' } }
          );
          if (!response.ok) throw new Error('Reverse geocoding failed');
          const data = await response.json();
          const city = data.address?.city || data.address?.town || data.address?.village || data.address?.county || '';
          
          setState({ latitude, longitude, city, loading: false, error: null });
        } catch (err) {
          console.error("Geocoding error:", err);
          setState({ latitude, longitude, city: '', loading: false, error: 'Failed to resolve city from coordinates.' });
        }
      },
      (err) => {
        let errorMessage = 'Failed to get your location.';
        if (err.code === 1) errorMessage = 'Location permission denied.';
        else if (err.code === 2) errorMessage = 'Location unavailable.';
        else if (err.code === 3) errorMessage = 'Location request timed out.';
        setState(s => ({ ...s, loading: false, error: errorMessage }));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  return state;
}