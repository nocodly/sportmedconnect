import { supabase } from '@/lib/supabaseClient';

export const updateOfferStatus = async (offerId, status) => {
  console.log(`[jobOfferUtils] Updating offer ${offerId} to status: ${status}`);
  try {
    const { data, error } = await supabase
      .from('job_offers')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', offerId)
      .select()
      .single();
    if (error) throw error;
    console.log(`[jobOfferUtils] Update success:`, data);
    return data;
  } catch (err) {
    console.error(`[jobOfferUtils] Update error:`, err);
    throw err;
  }
};

export const acceptJobOffer = (offerId) => updateOfferStatus(offerId, 'accepted');
export const rejectJobOffer = (offerId) => updateOfferStatus(offerId, 'rejected');
export const rejectApplicant = (offerId) => updateOfferStatus(offerId, 'rejected');

export const selectDoctor = async (offerId) => {
  console.log(`[jobOfferUtils] Selecting doctor for offer ${offerId}`);
  try {
    const { data: offer, error: offerError } = await supabase
      .from('job_offers')
      .select('event_id, doctor_id')
      .eq('id', offerId)
      .single();
    if (offerError) throw offerError;

    const updatedOffer = await updateOfferStatus(offerId, 'selected');

    const { error: eventError } = await supabase
      .from('events')
      .update({ confirmed_doctor_id: offer.doctor_id, status: 'confirmed' })
      .eq('id', offer.event_id);
    
    if (eventError) throw eventError;
    console.log(`[jobOfferUtils] Event ${offer.event_id} updated with confirmed doctor ${offer.doctor_id}`);

    return updatedOffer;
  } catch (err) {
    console.error(`[jobOfferUtils] selectDoctor error:`, err);
    throw err;
  }
};

export const getJobOffers = async (doctorId) => {
  console.log("\n=== DASHBOARD QUERY ===");
  console.log("Fetch start");
  console.log(`Current user ID (Doctor): ${doctorId}`);
  
  const queryFilter = { doctor_id: doctorId };
  console.log("Query filter:", queryFilter);
  
  try {
    const { data, error } = await supabase
      .from('job_offers')
      .select(`
        *,
        event:events(*),
        organizer:users!job_offers_organizer_id_fkey(*)
      `)
      .eq('doctor_id', doctorId) // CRITICAL FIX: Using doctor_id instead of creator_id
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Query error:', error);
      throw error;
    }
    
    console.log('Query result count:', data ? data.length : 0);
    console.log('Query result data:', data);
    console.log("=== DASHBOARD QUERY COMPLETE ===\n");
    
    return data || [];
  } catch (err) {
    console.error(`[jobOfferUtils] getJobOffers error:`, err);
    throw err;
  }
};

export const getApplicants = async (eventId) => {
  console.log(`[jobOfferUtils] Fetching applicants for event: ${eventId}`);
  try {
    const { data, error } = await supabase
      .from('job_offers')
      .select(`
        *,
        doctor:users!job_offers_doctor_id_fkey(*)
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error(`[jobOfferUtils] getApplicants error:`, err);
    throw err;
  }
};