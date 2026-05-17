import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';
import { checkDatabaseHealth } from '@/utils/databaseHealthCheck';
import createLogger from '@/utils/debugLogger';

const logger = createLogger('RoleContext');

const RoleContext = createContext({
  currentRole: null,
  switchRole: async () => {},
  doctorDataCache: null,
  clearCache: () => {},
});

export const RoleProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [currentRole, setCurrentRole] = useState(null);
  const [doctorDataCache, setDoctorDataCache] = useState(null);
  const isSwitchingRef = useRef(false);
  const cacheTimestampRef = useRef(null);
  const { toast } = useToast();

  const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

  useEffect(() => {
    logger.mount('RoleContext initialized');
    
    if (currentUser) {
      const dbRole = currentUser.role || 'client';
      logger.roleChange('N/A', dbRole);
      logger.info('Syncing role with currentUser', { userId: currentUser.id, role: dbRole });
      
      setCurrentRole(dbRole);
      localStorage.setItem('appRole', dbRole);
      
      if (dbRole === 'doctor') {
        logger.info('User is doctor - cache will be populated by components fetching data');
      }
    } else {
      logger.info('No currentUser - clearing role and cache');
      setCurrentRole(null);
      setDoctorDataCache(null);
      cacheTimestampRef.current = null;
      localStorage.removeItem('appRole');
    }
  }, [currentUser]);

  const isCacheValid = () => {
    if (!cacheTimestampRef.current || !doctorDataCache) {
      logger.cache('invalid - no cache or timestamp');
      return false;
    }
    
    const age = Date.now() - cacheTimestampRef.current;
    const isValid = age < CACHE_EXPIRY_MS;
    
    logger.cache(isValid ? 'valid' : 'expired', { 
      ageMs: age, 
      expiryMs: CACHE_EXPIRY_MS,
      data: doctorDataCache 
    });
    
    return isValid;
  };

  const cacheDoctorData = async (userId) => {
    logger.divider('CACHING DOCTOR DATA');
    logger.query('doctors', { userId, fields: ['specialties', 'sports_types'] });
    
    try {
      const { data: doctorData, error } = await supabase
        .from('doctors')
        .select('id, specialties, sports_types')
        .eq('id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        logger.error('cacheDoctorData query', error);
        return null;
      }

      if (doctorData) {
        logger.response('Cache query', doctorData);
        
        const cachedData = {
          specialties: Array.isArray(doctorData.specialties) ? doctorData.specialties : [],
          sports_types: Array.isArray(doctorData.sports_types) ? doctorData.sports_types : []
        };
        
        logger.cache('created', cachedData);
        setDoctorDataCache(cachedData);
        cacheTimestampRef.current = Date.now();
        
        return cachedData;
      } else {
        logger.warn('No doctor record found for caching');
        const emptyCache = { specialties: [], sports_types: [] };
        setDoctorDataCache(emptyCache);
        cacheTimestampRef.current = Date.now();
        return emptyCache;
      }
    } catch (err) {
      logger.error('cacheDoctorData exception', err);
      return null;
    }
  };

  const clearCache = () => {
    logger.cache('cleared');
    setDoctorDataCache(null);
    cacheTimestampRef.current = null;
  };

  const switchRole = async (newRole) => {
    if (newRole !== 'doctor' && newRole !== 'client') {
      logger.error('switchRole', new Error('Invalid role'));
      return;
    }

    if (!currentUser?.id) {
      const error = new Error('You must be logged in to switch roles.');
      logger.error('switchRole', error);
      throw error;
    }

    if (isSwitchingRef.current) {
      logger.warn('Role switch already in progress, ignoring duplicate request');
      return;
    }

    isSwitchingRef.current = true;
    logger.divider('ROLE SWITCH START');
    logger.roleChange(currentRole, newRole);
    logger.info('Switch details', { userId: currentUser.id, from: currentRole, to: newRole });

    try {
      const healthStatus = await checkDatabaseHealth(currentUser.id, currentUser.email);

      if (!healthStatus.healthy) {
        throw new Error('Database connection issue.');
      }

      if (newRole === 'doctor') {
        logger.info('Switching TO doctor role');
        
        // Cache data before switching
        await cacheDoctorData(currentUser.id);
        
        // Check if doctors record exists
        logger.query('doctors', { userId: currentUser.id, operation: 'existence check' });
        const { data: existingDoctor, error: checkError } = await supabase
          .from('doctors')
          .select('id, specialties, sports_types')
          .eq('id', currentUser.id)
          .maybeSingle();

        if (checkError && checkError.code !== 'PGRST116') {
          throw new Error(`Failed to check doctor profile: ${checkError.message}`);
        }

        if (!existingDoctor) {
          logger.info('No doctor record found, creating new one');
          const { error: insertError } = await supabase
            .from('doctors')
            .insert([{ 
              id: currentUser.id, 
              specialties: [], 
              sports_types: [] 
            }]);
            
          if (insertError && insertError.code !== '23505') {
            throw new Error(`Failed to create doctor profile: ${insertError.message}`);
          }
          
          logger.response('Doctor record created', { specialties: [], sports_types: [] });
        } else {
          logger.response('Existing doctor record found', existingDoctor);
        }

        // Update user role to doctor
        logger.query('users', { userId: currentUser.id, operation: 'update role to doctor' });
        const { error: updateError } = await supabase
          .from('users')
          .update({ role: 'doctor', updated_at: new Date().toISOString() })
          .eq('id', currentUser.id);

        if (updateError) {
          throw new Error(`Failed to update user role: ${updateError.message}`);
        }
        
        logger.response('User role updated', 'doctor');

      } else if (newRole === 'client') {
        logger.info('Switching TO client role');
        
        // Preserve doctor data so switching back to doctor restores the same profile.
        await cacheDoctorData(currentUser.id);

        // Update user role to client
        logger.query('users', { userId: currentUser.id, operation: 'update role to client' });
        const { error: updateError } = await supabase
          .from('users')
          .update({ role: 'client', updated_at: new Date().toISOString() })
          .eq('id', currentUser.id);

        if (updateError) {
          throw new Error(`Failed to update user role: ${updateError.message}`);
        }
        
        logger.response('User role updated', 'client');
      }

      logger.info('Role successfully switched to:', newRole);
      logger.divider('ROLE SWITCH COMPLETE');
      
      setCurrentRole(newRole);
      localStorage.setItem('appRole', newRole);

    } catch (err) {
      logger.error('switchRole', err);
      toast({ 
        title: 'Error Switching Role', 
        description: err.message || 'An unexpected error occurred.', 
        variant: 'destructive' 
      });
      throw err;
    } finally {
      isSwitchingRef.current = false;
    }
  };

  return (
    <RoleContext.Provider value={{ currentRole, switchRole, doctorDataCache, clearCache }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);