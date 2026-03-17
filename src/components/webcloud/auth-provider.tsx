'use client';

import { useEffect, useState, createContext, useContext } from 'react';
import { useAuthStore, initializeAuth } from '@/lib/auth-store';
import { getUserProfile } from '@/lib/firebase-db';
import type { User, Profile } from '@/types/firebase';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const initialized = useAuthStore((state) => state.initialized);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [initAttempted, setInitAttempted] = useState(false);

  const refreshProfile = async () => {
    if (!user?.uid) return;
    setProfileLoading(true);
    try {
      const profileData = await getUserProfile(user.uid);
      setProfile(profileData);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initializeAuth();
    setInitAttempted(true);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user?.uid) {
      refreshProfile();
    } else {
      setProfile(null);
    }
  }, [user?.uid]);

  // Safety timeout - if auth takes too long, show the page anyway
  const [safetyTimeout, setSafetyTimeout] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!initialized) {
        console.log('Auth initialization timeout, proceeding anyway');
        setSafetyTimeout(true);
      }
    }, 5000);
    
    return () => clearTimeout(timer);
  }, [initialized]);

  const isReady = initialized || safetyTimeout;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading: loading && !safetyTimeout,
        initialized: isReady,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
