import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Loader2, Navigation, User } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Default event marker
const eventIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Doctor location marker
const doctorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Auto-adjust bounds component
const MapBounds = ({ markers, center }) => {
  const map = useMap();
  useEffect(() => {
    // Validation guard: ensure map and required coordinates exist
    if (!map) return;

    if (markers.length > 0) {
      try {
        const bounds = L.latLngBounds(markers);
        // Ensure center coordinates exist before extending bounds
        if (center && center[0] != null && center[1] != null) {
          bounds.extend(center);
        }
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      } catch (error) {
        console.error("Error setting map bounds:", error);
      }
    } else if (center && center[0] != null && center[1] != null) {
      // Ensure center coordinates exist before calling setView
      map.setView(center, 13);
    }
  }, [markers, center, map]);
  return null;
};

const EventMap = ({ events = [], doctorLocation = null }) => {
  const [mapReady, setMapReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setMapReady(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Process events and apply a small visual offset to exact overlapping coordinates
  const processedEvents = useMemo(() => {
    const coordinateCounts = {};
    const result = [];

    events.forEach(event => {
      // Validation guard: skip events with missing coordinates
      if (event.latitude == null || event.longitude == null) {
        return;
      }

      const lat = parseFloat(event.latitude);
      const lng = parseFloat(event.longitude);
      
      if (isNaN(lat) || isNaN(lng)) {
        return;
      }

      const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
      
      let displayLat = lat;
      let displayLng = lng;

      // If we have multiple events at the exact same location, apply a tiny radial offset
      if (coordinateCounts[key] !== undefined) {
        coordinateCounts[key] += 1;
        const count = coordinateCounts[key];
        const offsetMultiplier = 0.0002; // Roughly 20 meters
        const angle = count * (Math.PI / 4); // 45 degree steps
        
        displayLat = lat + (offsetMultiplier * Math.cos(angle));
        displayLng = lng + (offsetMultiplier * Math.sin(angle));
      } else {
        coordinateCounts[key] = 0;
      }

      result.push({
        ...event,
        displayLat,
        displayLng
      });
    });

    return result;
  }, [events]);

  // Safe center position calculation with null checks
  const centerPosition = useMemo(() => {
    if (doctorLocation && doctorLocation.lat != null && doctorLocation.lng != null) {
      return [doctorLocation.lat, doctorLocation.lng];
    }
    if (processedEvents.length > 0) {
      return [processedEvents[0].displayLat, processedEvents[0].displayLng];
    }
    return [51.505, -0.09]; // Default fallback (London)
  }, [doctorLocation, processedEvents]);

  const markerPositions = processedEvents.map(ev => [ev.displayLat, ev.displayLng]);

  return (
    <div className="w-full h-[500px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative z-0">
      {!mapReady && (
        <div className="absolute inset-0 bg-slate-50 flex items-center justify-center z-10">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      )}
      
      {mapReady && (
        <MapContainer 
          center={centerPosition} 
          zoom={13} 
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          
          <MapBounds 
            markers={markerPositions} 
            center={doctorLocation && doctorLocation.lat != null && doctorLocation.lng != null ? [doctorLocation.lat, doctorLocation.lng] : null} 
          />

          {/* Doctor Location Marker with validation guard */}
          {doctorLocation && doctorLocation.lat != null && doctorLocation.lng != null && (
            <Marker position={[doctorLocation.lat, doctorLocation.lng]} icon={doctorIcon}>
              <Popup className="custom-popup">
                <div className="font-bold text-slate-800 flex flex-col gap-1 pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-red-500" /> 
                    {doctorLocation.label || 'Your Location'}
                  </div>
                  {doctorLocation.address && (
                    <span className="text-xs text-slate-500 font-normal">
                      {doctorLocation.address}
                    </span>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {/* Event Markers */}
          {processedEvents.map((event) => (
            <Marker 
              key={event.id} 
              position={[event.displayLat, event.displayLng]}
              icon={eventIcon}
            >
              <Popup>
                <div className="p-1 min-w-[200px]">
                  <h3 className="font-black text-slate-900 text-[15px] mb-1 leading-tight">{event.sport_type}</h3>
                  <p className="text-[12px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded inline-block mb-2 border border-blue-100">
                    {event.required_speciality}
                  </p>
                  
                  <div className="text-[12px] text-slate-600 mb-3 space-y-1">
                    <div className="flex items-start gap-1.5 font-medium">
                      <Navigation className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" />
                      <span className="truncate">{event.city}</span>
                    </div>
                    <div className="text-emerald-600 font-bold ml-5">
                      {event.distance != null && !isNaN(event.distance) 
                        ? `${Number(event.distance).toFixed(1)} km away` 
                        : 'Distance N/A'}
                    </div>
                  </div>

                  <Button 
                    onClick={() => navigate(`/event/${event.id}`)}
                    className="w-full h-8 text-[12px] font-bold bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    View Details
                  </Button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}
    </div>
  );
};

export default EventMap;