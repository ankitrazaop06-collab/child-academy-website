import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { clampString, LIMITS } from '../lib/validation';
import { ADMIN_EMAIL, type UserProfile, type UserRole } from '../types/academy';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isActualAdmin: boolean;
  effectiveRole: UserRole;
  setPreviewRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const isBootstrappedAdmin =
    user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  try {
    const snap = await getDoc(userRef);
    if (isBootstrappedAdmin) {
      // Ensure admin grant document exists for rules checks
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email: clampString(user.email ?? '', LIMITS.emailMax),
          grantedAt: serverTimestamp(),
        });
      }
    }

    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const defaultRole: UserRole = isBootstrappedAdmin ? 'admin' : 'parent';
    const newProfile = {
      uid: user.uid,
      email: clampString(user.email ?? '', LIMITS.emailMax),
      displayName: clampString(user.displayName ?? user.email?.split('@')[0] ?? 'Member', LIMITS.nameMax),
      photoUrl: clampString(user.photoURL ?? '', LIMITS.urlMax),
      role: defaultRole,
      phone: '',
      assignedClassIds: [],
      linkedStudentIds: [],
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);
    const created = await getDoc(userRef);
    return created.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewRole, setPreviewRoleState] = useState<UserRole>('admin');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const loaded = await ensureUserProfile(user);
          setProfile(loaded);
          setPreviewRoleState(loaded.role);
        } catch (err) {
          console.error('Profile initialization error:', err);
          setAuthError('Could not load your academy profile. Please try signing in again.');
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isActualAdmin =
    Boolean(profile?.role === 'admin') ||
    Boolean(firebaseUser?.emailVerified && firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());

  const effectiveRole: UserRole = isActualAdmin ? previewRole : profile?.role ?? 'parent';

  const setPreviewRole = (role: UserRole) => {
    if (isActualAdmin) {
      setPreviewRoleState(role);
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
        return;
      }
      setAuthError('Unable to sign in with Google right now. Please try again.');
      console.error('Auth error:', error);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setPreviewRoleState('admin');
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (snap.exists()) {
        const p = snap.data() as UserProfile;
        setProfile(p);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isActualAdmin,
        effectiveRole,
        setPreviewRole,
        signInWithGoogle,
        logout,
        refreshProfile,
        authError,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
