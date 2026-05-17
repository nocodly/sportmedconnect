import React, { createContext, useState, useEffect } from 'react';
import { supabase, verifySupabaseConnection } from '@/lib/supabaseClient';
import { useToast } from '@/hooks/use-toast';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(true);
  const [selectedRole, setSelectedRole] = useState(null);
  const { toast } = useToast();

  const isAuthenticated = !!currentUser;

  const getRedirectUrl = () => `${window.location.origin}/auth/callback`;

  const buildProfileFromAuthUser = (authUser) => {
    const metadata = authUser?.user_metadata || {};
    const email = authUser?.email || '';
    const fallbackName = email ? email.split('@')[0] : 'User';

    return {
      id: authUser.id,
      email,
      full_name: metadata.full_name || metadata.name || fallbackName,
      role: metadata.role || 'client',
      city: metadata.city || null,
      phone: metadata.phone || null,
      doctor_speciality: metadata.doctor_speciality || null,
      updated_at: new Date().toISOString(),
    };
  };

  const ensureDoctorRecord = async (userId) => {
    const { data: doctorRecord, error: doctorCheckError } = await supabase
      .from('doctors')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (doctorCheckError && doctorCheckError.code !== 'PGRST116') {
      throw doctorCheckError;
    }

    if (!doctorRecord) {
      const { error: doctorInsertError } = await supabase
        .from('doctors')
        .insert([{
          id: userId,
          specialties: [],
          sports_types: [],
        }]);

      if (doctorInsertError && doctorInsertError.code !== '23505') {
        throw doctorInsertError;
      }
    }
  };

  const loadUserProfile = async (authUser) => {
    try {
      const isConnected = await verifySupabaseConnection(3);
      setIsDbConnected(isConnected);
      
      if (!isConnected) {
        console.error('AUTH: Database connection lost during profile load.');
        toast({ title: 'Connection Error', description: 'Cannot reach database.', variant: 'destructive' });
        return null;
      }

      const userId = authUser?.id;
      if (!userId) {
        return null;
      }

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (userError) throw userError;

      if (userData) {
        if (userData.role === 'doctor') {
          await ensureDoctorRecord(userId);
        }
        setCurrentUser(userData);
        return userData;
      }

      const profilePayload = buildProfileFromAuthUser(authUser);
      const { data: insertedUser, error: insertError } = await supabase
        .from('users')
        .upsert(profilePayload, { onConflict: 'id' })
        .select('*')
        .single();

      if (insertError) throw insertError;

      if (insertedUser?.role === 'doctor') {
        await ensureDoctorRecord(userId);
      }

      setCurrentUser(insertedUser);
      return insertedUser;
    } catch (err) {
      console.error('AUTH: Failed to fetch user profile', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    let subscription = null;

    const initSession = async () => {
      setIsLoading(true);
      
      const connected = await verifySupabaseConnection(3);
      if (mounted) setIsDbConnected(connected);
      
      if (!connected) {
        console.error("AUTH: Cannot establish connection to Supabase database.");
        if (mounted) setIsLoading(false);
        return;
      }

      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        
        if (session?.user && mounted) {
          await loadUserProfile(session.user);
        } else if (mounted) {
          setCurrentUser(null);
          setIsLoading(false);
        }

        const authListener = supabase.auth.onAuthStateChange(async (event, session) => {
          if (!mounted) return;
          if (event === 'SIGNED_OUT') {
            setCurrentUser(null);
            setIsLoading(false);
          } else if (session?.user) {
            setIsLoading(true);
            await loadUserProfile(session.user);
          }
        });
        
        subscription = authListener.data.subscription;
      } catch (err) {
        console.error("AUTH: Session initialization error:", err);
        if (mounted) setIsLoading(false);
      }
    };

    initSession();

    return () => {
      mounted = false;
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    if (!isDbConnected) {
      const retry = await verifySupabaseConnection(2);
      if (!retry) return { success: false, error: "Database connection unavailable. Please try again later." };
      setIsDbConnected(true);
    }
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      
      const profile = await loadUserProfile(data.user);
      return { success: true, user: profile, authUser: data.user };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err.message };
    }
  };

  const signup = async (email, password, profileData) => {
    if (!isDbConnected) {
      const retry = await verifySupabaseConnection(2);
      if (!retry) return { success: false, error: "Database connection unavailable." };
      setIsDbConnected(true);
    }

    setIsLoading(true);

    try {
      const metadata = {
        full_name: profileData?.full_name || '',
        role: profileData?.role || 'client',
        city: profileData?.city || '',
        phone: profileData?.phone || '',
        doctor_speciality: profileData?.doctor_speciality || '',
      };

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getRedirectUrl(),
          data: metadata,
        },
      });

      if (error) throw error;
      if (!data?.user) throw new Error('Signup failed: user was not created.');

      if (data.session?.user) {
        const profile = await loadUserProfile(data.user);
        return {
          success: true,
          user: profile,
          authUser: data.user,
          requiresEmailConfirmation: false,
        };
      }

      setIsLoading(false);
      return {
        success: true,
        authUser: data.user,
        requiresEmailConfirmation: true,
      };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: err.message };
    }
  };

  const logout = async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    setCurrentUser(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, isAuthenticated, isDbConnected, selectedRole, setSelectedRole, login, signup, logout, getRedirectUrl }}>
      {children}
    </AuthContext.Provider>
  );
};