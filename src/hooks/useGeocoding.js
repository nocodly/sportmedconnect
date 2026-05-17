import { useState, useRef } from 'react';

export function useGeocoding() {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const timeoutRef = useRef(null);

  const searchAddresses = (query) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!query || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    setLoading(true);
    setError(null);

    timeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'en'
            }
          }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch addresses');
        }

        const data = await response.json();
        setSuggestions(data);
      } catch (err) {
        console.error('Geocoding search error:', err);
        setError('Failed to load address suggestions.');
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 600); // 600ms debounce
  };

  const geocodeAddress = async (addressStr) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(addressStr)}&format=json&limit=1`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );

      if (!response.ok) throw new Error('Geocoding failed');
      
      const data = await response.json();
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lon: parseFloat(data[0].lon)
        };
      }
      return null;
    } catch (err) {
      console.error('Geocoding error:', err);
      setError('Could not resolve coordinates for this address.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    searchAddresses,
    geocodeAddress,
    loading,
    error,
    suggestions,
    setSuggestions
  };
}