import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isTransientFirestoreUnavailable,
  OperationType,
} from '../firebase';

export type SpicePref =
  | 'Mild Pepper'
  | 'Campus Classic (Medium)'
  | 'Extra Ata Rodo (Hot)';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  preferredHall: string;
  preferredSpice: SpicePref;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type KitchenNoteKind =
  | 'bowl_3d'
  | 'research'
  | 'search_match'
  | 'decision';

export interface SavedKitchenNote {
  id: string;
  userUid: string;
  kind: KitchenNoteKind;
  title: string;
  summary: string;
  createdAt?: unknown;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  notes: SavedKitchenNote[];
  authError: string;
  signingIn: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  updatePreferences: (hall: string, spice: SpicePref) => Promise<void>;
  saveKitchenNote: (
    kind: KitchenNoteKind,
    title: string,
    summary: string
  ) => Promise<void>;
  deleteKitchenNote: (noteId: string) => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notes, setNotes] = useState<SavedKitchenNote[]>([]);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Ensure owner-isolated /users/{uid} doc exists and sync real-time notes when signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setProfile(null);
      setNotes([]);
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    const unsubProfile = onSnapshot(
      userRef,
      async (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const safeName = (user.displayName || 'UI Student').trim().slice(0, 80) || 'UI Student';
          const safeEmail = (user.email || '').trim().slice(0, 120);
          if (!safeEmail || safeEmail.length < 3) return;
          try {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: safeName,
              email: safeEmail,
              preferredHall: 'Indomie Stand (Direct Pickup)',
              preferredSpice: 'Campus Classic (Medium)',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            if (isTransientFirestoreUnavailable(error)) return;
            handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
          }
        }
      },
      (error) => {
        if (isTransientFirestoreUnavailable(error)) return;
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    );

    const notesQuery = query(
      collection(db, 'users', user.uid, 'kitchenNotes'),
      where('userUid', '==', user.uid),
      limit(50)
    );
    const unsubNotes = onSnapshot(
      notesQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as SavedKitchenNote),
          id: d.id,
        }));
        list.sort((a, b) => {
          const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setNotes(list);
      },
      (error) => {
        if (isTransientFirestoreUnavailable(error)) return;
        handleFirestoreError(
          error,
          OperationType.LIST,
          `users/${user.uid}/kitchenNotes`
        );
      }
    );

    return () => {
      unsubProfile();
      unsubNotes();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    await signOut(auth);
  }, []);

  const updatePreferences = useCallback(
    async (hall: string, spice: SpicePref) => {
      if (!user || !user.emailVerified) return;
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          preferredHall: hall.trim().slice(0, 80),
          preferredSpice: spice,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (isTransientFirestoreUnavailable(error)) return;
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const saveKitchenNote = useCallback(
    async (kind: KitchenNoteKind, title: string, summary: string) => {
      if (!user || !user.emailVerified) {
        throw new Error('Please sign in with Google first to save to your account.');
      }
      const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const noteRef = doc(db, 'users', user.uid, 'kitchenNotes', noteId);
      const userRef = doc(db, 'users', user.uid);
      const cleanTitle = title.trim().slice(0, 120) || 'Saved Kitchen Item';
      const cleanSummary = summary.trim().slice(0, 600) || 'Saved preset';

      try {
        if (!profile) {
          const safeName = (user.displayName || 'UI Student').trim().slice(0, 80) || 'UI Student';
          const safeEmail = (user.email || '').trim().slice(0, 120);
          await setDoc(userRef, {
            uid: user.uid,
            displayName: safeName,
            email: safeEmail,
            preferredHall: 'Indomie Stand (Direct Pickup)',
            preferredSpice: 'Campus Classic (Medium)',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await setDoc(noteRef, {
          id: noteId,
          userUid: user.uid,
          kind,
          title: cleanTitle,
          summary: cleanSummary,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        if (isTransientFirestoreUnavailable(error)) {
          throw new Error('You appear to be offline. Reconnect to save this note.');
        }
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `users/${user.uid}/kitchenNotes/${noteId}`
        );
      }
    },
    [profile, user]
  );

  const deleteKitchenNote = useCallback(
    async (noteId: string) => {
      if (!user || !user.emailVerified) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'kitchenNotes', noteId));
      } catch (error) {
        if (isTransientFirestoreUnavailable(error)) return;
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `users/${user.uid}/kitchenNotes/${noteId}`
        );
      }
    },
    [user]
  );

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        notes,
        authError,
        signingIn,
        signInWithGoogle,
        signOutUser,
        updatePreferences,
        saveKitchenNote,
        deleteKitchenNote,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
