import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';

export const useResponseCounter = (doctorId = null) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentDoctorCount, setCurrentDoctorCount] = useState(0);

  const fetchDoctorCount = useCallback(async (id) => {
    if (!id) return 0;
    try {
      console.log(`[useResponseCounter] Fetching count for doctor: ${id}`);
      const { count, error } = await supabase
        .from('doctor_applications')
        .select('*', { count: 'exact', head: true })
        .eq('doctor_id', id);
      
      if (error) throw error;
      console.log(`[useResponseCounter] Count fetched successfully: ${count}`);
      setCurrentDoctorCount(count || 0);
      return count || 0;
    } catch (err) {
      console.error('[useResponseCounter] Failed to fetch doctor response count:', err);
      return 0;
    }
  }, []);

  useEffect(() => {
    if (doctorId) {
      fetchDoctorCount(doctorId);

      console.log(`[useResponseCounter] Setting up realtime subscription for doctor_applications`);
      const channel = supabase.channel(`doctor_applications_count_${doctorId}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'doctor_applications',
          filter: `doctor_id=eq.${doctorId}`
        }, (payload) => {
          console.log(`[useResponseCounter] Realtime update received:`, payload);
          fetchDoctorCount(doctorId);
        })
        .subscribe((status, err) => {
          if (err) console.error('[useResponseCounter] Subscription error:', err);
          else console.log('[useResponseCounter] Subscription status:', status);
        });

      return () => {
        console.log(`[useResponseCounter] Cleaning up realtime subscription`);
        supabase.removeChannel(channel);
      };
    }
  }, [doctorId, fetchDoctorCount]);

  const getResponseCount = useCallback(async (eventId) => {
    if (!eventId) return 0;
    try {
      const { count, error } = await supabase
        .from('doctor_applications')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);
      
      if (error) throw error;
      return count || 0;
    } catch (err) {
      console.error('[useResponseCounter] Failed to fetch response count:', err);
      return 0;
    }
  }, []);

  const getDoctorResponseCount = useCallback(async (docId) => {
    return fetchDoctorCount(docId);
  }, [fetchDoctorCount]);

  const hasResponded = useCallback(async (docId, eventId) => {
    if (!docId || !eventId) return false;
    try {
      const { data, error } = await supabase
        .from('doctor_applications')
        .select('id')
        .eq('doctor_id', docId)
        .eq('event_id', eventId)
        .maybeSingle();
      
      if (error) throw error;
      return !!data;
    } catch (err) {
      console.error('[useResponseCounter] Failed to check response:', err);
      return false;
    }
  }, []);

  const addResponse = useCallback(async (docId, eventId, message = '', rate = null) => {
    if (!docId || !eventId) {
      toast({ title: 'Error', description: 'Missing doctor or event details.', variant: 'destructive' });
      return false;
    }
    setLoading(true);
    try {
      console.log(`[useResponseCounter] Submitting application: docId=${docId}, eventId=${eventId}`);
      const { error } = await supabase
        .from('doctor_applications')
        .insert([{ 
          doctor_id: docId, 
          event_id: eventId,
          message: message,
          proposed_hourly_rate_usd: rate,
          status: 'pending'
        }]);
      
      if (error) throw error;
      
      console.log(`[useResponseCounter] Application submitted successfully`);
      toast({ title: 'Success', description: 'Application submitted successfully!' });
      
      // Dispatch custom event for dashboard refetching
      console.log(`[useResponseCounter] Dispatching dashboard:refresh event`);
      window.dispatchEvent(new Event('dashboard:refresh'));
      
      if (doctorId === docId) {
        fetchDoctorCount(docId);
      }
      
      return true;
    } catch (err) {
      console.error('[useResponseCounter] Failed to add response:', err);
      toast({ title: 'Error', description: err.message || 'Failed to submit application.', variant: 'destructive' });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast, doctorId, fetchDoctorCount]);

  const refetch = useCallback(() => {
    console.log(`[useResponseCounter] Manual refetch triggered`);
    if (doctorId) fetchDoctorCount(doctorId);
  }, [doctorId, fetchDoctorCount]);

  return {
    getResponseCount,
    getDoctorResponseCount,
    hasResponded,
    addResponse,
    currentDoctorCount,
    refetch,
    loading
  };
};