import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from '../types.ts';
import { campusStayApi, getAuthToken, setAuthToken } from '../api/client.ts';
import { auth, signInWithGooglePopup, signOutFirebase } from '../../lib/firebase.ts';

interface AuthContextType {
  currentUser: User | null;
  token: string | null;
  authLoading: boolean;
  isFirebaseAuthenticated: boolean;
  setCurrentUser: (user: User | null) => void;
  signInWithGoogle: () => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  register: (data: {
    email: string;
    fullName: string;
    password: string;
    role: 'student' | 'landlord';
    phoneNumber?: string;
    university?: string;
  }) => Promise<User>;
  claimAdmin: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isFirebaseAuthenticated, setIsFirebaseAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const session = await campusStayApi.getSession();
        if (!active || !session) return;
        setAuthToken(session.token);
        setToken(session.token);
        setCurrentUserState(session.user);
        setIsFirebaseAuthenticated(false);
      } catch {
        // No active HttpOnly session cookie
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void restoreSession();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setIsFirebaseAuthenticated(false);
        const currentTok = getAuthToken();
        if (currentTok && !currentTok.startsWith('cs1.')) {
          setAuthToken(null);
          setToken(null);
          setCurrentUserState(null);
        }
        return;
      }

      try {
        const idToken = await fbUser.getIdToken();
        setAuthToken(idToken);
        setToken(idToken);
        const me = await campusStayApi.getMe(idToken);
        if (!active) return;
        setCurrentUserState(me);
        setIsFirebaseAuthenticated(true);
      } catch {
        if (!active) return;
        setIsFirebaseAuthenticated(false);
        const currentTok = getAuthToken();
        if (currentTok && !currentTok.startsWith('cs1.')) {
          setAuthToken(null);
          setToken(null);
          setCurrentUserState(null);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const setCurrentUser = (user: User | null) => {
    setCurrentUserState(user);
  };

  const signInWithGoogle = async (): Promise<User> => {
    const { idToken } = await signInWithGooglePopup();
    setAuthToken(idToken);
    setToken(idToken);
    const me = await campusStayApi.getMe(idToken);
    setCurrentUserState(me);
    setIsFirebaseAuthenticated(true);
    return me;
  };

  const login = async (email: string, password: string): Promise<User> => {
    const res = await campusStayApi.login(email, password);
    setAuthToken(res.token);
    setIsFirebaseAuthenticated(false);
    setCurrentUserState(res.user);
    setToken(res.token);
    return res.user;
  };

  const register = async (data: {
    email: string;
    fullName: string;
    password: string;
    role: 'student' | 'landlord';
    phoneNumber?: string;
    university?: string;
  }): Promise<User> => {
    const res = await campusStayApi.register(data);
    setAuthToken(res.token);
    setIsFirebaseAuthenticated(false);
    setCurrentUserState(res.user);
    setToken(res.token);
    return res.user;
  };

  const claimAdmin = async (email: string, password: string): Promise<User> => {
    const res = await campusStayApi.claimAdmin(email, password);
    setAuthToken(res.token);
    setIsFirebaseAuthenticated(false);
    setCurrentUserState(res.user);
    setToken(res.token);
    return res.user;
  };

  const logout = async () => {
    try {
      await campusStayApi.logout();
    } catch {
      // ignore network error on logout
    }
    try {
      await signOutFirebase();
    } catch {
      // ignore signOut failure if local session
    }
    setAuthToken(null);
    setIsFirebaseAuthenticated(false);
    setCurrentUserState(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        authLoading,
        isFirebaseAuthenticated,
        setCurrentUser,
        signInWithGoogle,
        login,
        register,
        claimAdmin,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
