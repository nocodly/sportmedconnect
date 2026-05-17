import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { calculateDistance } from '@/utils/distanceCalculator';
import FilterPanel from '@/components/FilterPanel';
import EventCard from '@/components/EventCard';
import EventMap from '@/components/EventMap';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Map, List, History } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ACTIVE_EVENT_STATUSES = [
  'open',
  'application_sent',
  'doctor_selected',
  'Відправлено',
  'Лікаря обрано',
  'Р’С–РґРїСЂР°РІР»РµРЅРѕ',
  'Р›С–РєР°СЂСЏ РѕР±СЂР°РЅРѕ',
];

const DoctorEventsPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [filters, setFilters] = useState({
    selectedSpecialties: [],
    selectedSportTypes: [],
    selectedCity: '',
    showOnlyMatching: false,
    doctorLocation: null,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: eventsData, error } = await supabase
        .from('events')
        .select('id, sport_type, required_speciality, location_name, city, full_address, date_from, event_date, time_from, event_time, participants_count, offered_hourly_rate_usd, description, status, urgency_level, latitude, longitude, creator:users!creator_id(id, full_name, email)')
        .in('status', ACTIVE_EVENT_STATUSES)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEvents(eventsData || []);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load events', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (currentUser?.id) {
      fetchData();

      const eventsChannel = supabase.channel('doctor_events_channel')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'events'
        }, () => {
          fetchData();
        }).subscribe();

      const handleDashboardRefresh = () => {
        fetchData();
      };

      window.addEventListener('dashboard-refresh', handleDashboardRefresh);

      return () => {
        supabase.removeChannel(eventsChannel);
        window.removeEventListener('dashboard-refresh', handleDashboardRefresh);
      };
    }
  }, [currentUser, fetchData]);

  const todayStr = new Date().toISOString().split('T')[0];

  const activeEvents = useMemo(
    () => events.filter((ev) => (ev.date_from || ev.event_date) >= todayStr),
    [events, todayStr]
  );

  const pastEvents = useMemo(
    () => events.filter((ev) => (ev.date_from || ev.event_date) < todayStr),
    [events, todayStr]
  );

  const specialtyCountMap = useMemo(() => {
    const counts = {};
    activeEvents.forEach((ev) => {
      if (ev.required_speciality) {
        counts[ev.required_speciality] = (counts[ev.required_speciality] || 0) + 1;
      }
    });
    return counts;
  }, [activeEvents]);

  const sportCountMap = useMemo(() => {
    const counts = {};
    activeEvents.forEach((ev) => {
      if (ev.sport_type) {
        counts[ev.sport_type] = (counts[ev.sport_type] || 0) + 1;
      }
    });
    return counts;
  }, [activeEvents]);

  const filteredListEvents = useMemo(() => {
    let result = [...activeEvents];

    if (filters.showOnlyMatching && currentUser?.doctor_speciality) {
      result = result.filter((ev) => ev.required_speciality === currentUser.doctor_speciality);
    }

    result = result.map((ev) => {
      let dist = null;
      if (filters.doctorLocation?.lat && filters.doctorLocation?.lng && ev.latitude && ev.longitude) {
        dist = calculateDistance(
          filters.doctorLocation.lat,
          filters.doctorLocation.lng,
          parseFloat(ev.latitude),
          parseFloat(ev.longitude)
        );
      }
      return { ...ev, distance: dist };
    });

    result = result.filter((ev) => {
      const matchSpecialty = filters.showOnlyMatching
        ? true
        : filters.selectedSpecialties.length === 0 || filters.selectedSpecialties.includes(ev.required_speciality);

      const matchSport = filters.selectedSportTypes.length === 0 || filters.selectedSportTypes.includes(ev.sport_type);

      return matchSpecialty && matchSport;
    });

    result.sort((a, b) => {
      if (a.distance === null && b.distance === null) return 0;
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });

    return result;
  }, [activeEvents, filters, currentUser]);

  const filteredMapEvents = useMemo(() => {
    let result = [...activeEvents];

    if (filters.showOnlyMatching && currentUser?.doctor_speciality) {
      result = result.filter((ev) => ev.required_speciality === currentUser.doctor_speciality);
    }

    return result
      .filter((ev) => {
        const matchSpecialty = filters.showOnlyMatching
          ? true
          : filters.selectedSpecialties.length === 0 || filters.selectedSpecialties.includes(ev.required_speciality);
        const matchSport = filters.selectedSportTypes.length === 0 || filters.selectedSportTypes.includes(ev.sport_type);
        return matchSpecialty && matchSport;
      })
      .map((ev) => {
        let dist = null;
        if (filters.doctorLocation?.lat && filters.doctorLocation?.lng && ev.latitude && ev.longitude) {
          dist = calculateDistance(
            filters.doctorLocation.lat,
            filters.doctorLocation.lng,
            parseFloat(ev.latitude),
            parseFloat(ev.longitude)
          );
        }
        return { ...ev, distance: dist };
      });
  }, [activeEvents, filters, currentUser]);

  const clearAllFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      showOnlyMatching: false,
      selectedSpecialties: [],
      selectedSportTypes: [],
      selectedCity: ''
    }));
  }, []);

  const handleApplicationSubmitted = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 text-gray-500 font-bold">
        <div className="w-8 h-8 border-4 border-gray-800 border-t-transparent rounded-full animate-spin"></div>
        Loading events...
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Browse events · SportMedConnect</title>
        <meta name="description" content="Discover medical coverage opportunities near you using our location-based search." />
      </Helmet>

      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row gap-6 md:gap-8 pb-24 md:pb-10">
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            specialtyCountMap={specialtyCountMap}
            sportCountMap={sportCountMap}
          />

          <div className="flex-1 space-y-4 md:space-y-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 bg-white p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-1 tracking-tight">Browse events</h1>
                <p className="text-gray-500 font-bold text-sm md:text-base">
                  Found {filteredListEvents.length} active match{filteredListEvents.length !== 1 ? 'es' : ''}
                </p>
              </div>
            </div>

            <Tabs defaultValue="list" className="w-full">
              <TabsList className="bg-gray-200/50 p-1 rounded-xl mb-4 md:mb-6 w-full sm:w-auto flex flex-wrap h-auto">
                <TabsTrigger value="list" className="flex-1 sm:flex-none font-bold gap-2 px-4 md:px-6 py-2 md:py-2.5 data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-gray-600 data-[state=active]:text-gray-900 min-h-[44px]">
                  <List className="w-4 h-4" /> <span className="hidden xs:inline">List View</span>
                </TabsTrigger>
                <TabsTrigger value="map" className="flex-1 sm:flex-none font-bold gap-2 px-4 md:px-6 py-2 md:py-2.5 data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-gray-600 data-[state=active]:text-gray-900 min-h-[44px]">
                  <Map className="w-4 h-4" /> <span className="hidden xs:inline">Map View</span>
                </TabsTrigger>
                <TabsTrigger value="history" className="flex-1 sm:flex-none font-bold gap-2 px-4 md:px-6 py-2 md:py-2.5 data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg text-gray-600 data-[state=active]:text-gray-900 min-h-[44px]">
                  <History className="w-4 h-4" /> <span className="hidden xs:inline">Past</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="list" className="m-0 focus-visible:outline-none">
                {filteredListEvents.length === 0 ? (
                  <div className="bg-white border border-gray-200 rounded-2xl md:rounded-3xl p-8 md:p-16 text-center shadow-sm flex flex-col items-center justify-center">
                    <Map className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" />
                    <h3 className="text-lg md:text-xl font-black text-gray-800 mb-2">No events in this area</h3>
                    <p className="text-gray-500 font-medium max-w-md text-sm md:text-base">Try selecting a different city, or clearing your specialization filters.</p>
                    <Button
                      onClick={clearAllFilters}
                      className="mt-6 font-bold bg-gray-800 hover:bg-gray-900 text-white rounded-xl px-6 md:px-8 min-h-[44px]"
                    >
                      Clear Filters
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-0">
                    {filteredListEvents.map((ev) => (
                      <EventCard
                        key={`${ev.id}-${refreshTrigger}`}
                        event={ev}
                        distance={ev.distance}
                        priorityLevel={ev.distance !== null && ev.distance <= 25 ? 2 : 4}
                        onApplicationSubmitted={handleApplicationSubmitted}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="map" className="m-0 focus-visible:outline-none h-[60vh] min-h-[400px] border border-gray-200 rounded-xl overflow-hidden">
                <EventMap
                  events={filteredMapEvents}
                  doctorLocation={filters.doctorLocation}
                />
              </TabsContent>

              <TabsContent value="history" className="m-0 focus-visible:outline-none">
                {pastEvents.length === 0 ? (
                  <div className="bg-white border border-gray-200 rounded-2xl md:rounded-3xl p-8 md:p-16 text-center shadow-sm flex flex-col items-center justify-center">
                    <History className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mb-4" />
                    <h3 className="text-lg md:text-xl font-black text-gray-800 mb-2">No past events</h3>
                    <p className="text-gray-500 font-medium max-w-md text-sm md:text-base">There are no expired events in the system yet.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-0 opacity-70">
                    {pastEvents.map((ev) => (
                      <EventCard
                        key={ev.id}
                        event={ev}
                        distance={null}
                        priorityLevel={4}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </>
  );
};

export default DoctorEventsPage;