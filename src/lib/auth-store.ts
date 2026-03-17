import { create } from 'zustand';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  signInWithPopup,
  onAuthStateChanged,
  updateProfile as updateFirebaseProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { ref, set, get } from 'firebase/database';
import { auth, googleProvider, database } from './firebase';
import { User, AuthStore, Profile } from '@/types/firebase';

/**
 * Convert Firebase User to our custom User type
 */
const mapFirebaseUser = (firebaseUser: FirebaseUser): User => ({
  uid: firebaseUser.uid,
  email: firebaseUser.email,
  displayName: firebaseUser.displayName,
  photoURL: firebaseUser.photoURL,
  emailVerified: firebaseUser.emailVerified,
  createdAt: new Date(firebaseUser.metadata.creationTime || Date.now()),
  lastLoginAt: firebaseUser.metadata.lastSignInTime 
    ? new Date(firebaseUser.metadata.lastSignInTime) 
    : null,
});

/**
 * Create user profile in database
 */
const createUserProfile = async (firebaseUser: FirebaseUser): Promise<void> => {
  const profileRef = ref(database, `users/${firebaseUser.uid}/profile`);
  const snapshot = await get(profileRef);
  
  if (!snapshot.exists()) {
    const profile: Profile = {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
      email: firebaseUser.email || '',
      photoURL: firebaseUser.photoURL || undefined,
      bio: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      storageUsed: 0,
      fileCount: 0,
    };
    
    await set(profileRef, {
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    });
  }
};

/**
 * Auth store using Zustand
 */
export const useAuthStore = create<AuthStore>((set, get) => ({
  // State
  user: null,
  firebaseUser: null,
  loading: true,
  error: null,
  initialized: false,

  // Actions
  login: async (email: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await createUserProfile(result.user);
      set({ 
        user: mapFirebaseUser(result.user), 
        firebaseUser: result.user,
        loading: false 
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  register: async (email: string, password: string, displayName?: string) => {
    set({ loading: true, error: null });
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update display name if provided
      if (displayName && result.user) {
        await updateFirebaseProfile(result.user, { displayName });
      }
      
      await createUserProfile(result.user);
      set({ 
        user: mapFirebaseUser(result.user), 
        firebaseUser: result.user,
        loading: false 
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ loading: true, error: null });
    try {
      await signOut(auth);
      set({ user: null, firebaseUser: null, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Logout failed';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  loginWithGoogle: async () => {
    set({ loading: true, error: null });
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await createUserProfile(result.user);
      set({ 
        user: mapFirebaseUser(result.user), 
        firebaseUser: result.user,
        loading: false 
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Google sign-in failed';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  resetPassword: async (email: string) => {
    set({ loading: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password reset failed';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  setUser: (user: User | null) => set({ user }),
  setFirebaseUser: (firebaseUser: FirebaseUser | null) => set({ firebaseUser }),
  setLoading: (loading: boolean) => set({ loading }),
  setError: (error: string | null) => set({ error }),
  clearError: () => set({ error: null }),
}));

/**
 * Initialize auth state listener
 * Should be called once in the app layout
 */
export const initializeAuth = (): (() => void) => {
  const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
    const store = useAuthStore.getState();
    
    if (firebaseUser) {
      await createUserProfile(firebaseUser);
      store.setUser(mapFirebaseUser(firebaseUser));
      store.setFirebaseUser(firebaseUser);
    } else {
      store.setUser(null);
      store.setFirebaseUser(null);
    }
    
    store.setLoading(false);
    
    if (!store.initialized) {
      useAuthStore.setState({ initialized: true });
    }
  });

  return unsubscribe;
};

/**
 * Hook to check if user is authenticated
 */
export const useIsAuthenticated = () => {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  return { isAuthenticated: !!user, loading };
};

/**
 * Hook to get current user
 */
export const useCurrentUser = () => {
  return useAuthStore((state) => state.user);
};
