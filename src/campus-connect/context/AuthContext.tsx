import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { User, UserRole } from '../types.ts';
import { campusStayApi, setAuthToken } from '../api/client.ts';
import { auth, signInWithGooglePopup, signOutFirebase } from '../../lib/firebase.ts';

interface AuthContextType {
  currentUser: User;
  token: string;
  allUsers: User[];
  isFirebaseAuthenticated: boolean;
  setCurrentUser: (user: User) => void;
  switchUserRole: (role: UserRole) => void;
  switchUserById: (userId: string) => void;
  signInWithGoogle: () => Promise<User>;
  login: (email: string) => Promise<void>;
  register: (data: {
    email: string;
    fullName: string;
    role: string;
    phoneNumber?: string;
    university?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_EVAL_USER: User = {
  id: 'usr-student-1',
  email: 'brian.omondi@students.strathmore.edu',
  fullName: 'Brian Omondi',
  phoneNumber: '+254 712 345 678',
  role: 'student',
  university: 'Strathmore University',
  studentId: 'ST-104829',
  courseOfStudy: 'BSc Informatics & Computer Science',
  isVerified: true,
  kycStatus: 'verified',
  createdAt: '2026-01-15T08:00:00Z'
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUserState] = useState<User>(DEFAULT_EVAL_USER);
  const [token, setToken] = useState<string>('');
  const [isFirebaseAuthenticated, setIsFirebaseAuthenticated] = useState(false);

  const fetchUsers = async (activeUserId?: string) => {
    try {
      const users = await campusStayApi.getUsers();
      setAllUsers(users);
      const targetId = activeUserId || currentUser.id;
      const matched = users.find((u) => u.id === targetId);
      if (matched) setCurrentUserState(matched);
    } catch {
      // ignore transient startup failure
    }
  };

  useEffect(() => {
    fetchUsers();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setIsFirebaseAuthenticated(false);
        setAuthToken(null);
        return;
      }

      try {
        const idToken = await fbUser.getIdToken();
        setAuthToken(idToken);
        setToken(idToken);
        const me = await campusStayApi.getMe(idToken);
        setCurrentUserState(me);
        setIsFirebaseAuthenticated(true);
        await fetchUsers(me.id);
      } catch {
        setIsFirebaseAuthenticated(false);
        setAuthToken(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const setCurrentUser = (user: User) => {
    setCurrentUserState(user);
    setAuthToken(null);
    setIsFirebaseAuthenticated(false);
    setToken(`eval_${user.id}`);
  };

  const switchUserRole = (role: UserRole) => {
    const target = allUsers.find((u) => u.role === role);
    if (target) {
      setCurrentUser(target);
    }
  };

  const switchUserById = (userId: string) => {
    const target = allUsers.find((u) => u.id === userId);
    if (target) {
      setCurrentUser(target);
    }
  };

  const signInWithGoogle = async (): Promise<User> => {
    const { idToken } = await signInWithGooglePopup();
    setAuthToken(idToken);
    setToken(idToken);
    const me = await campusStayApi.getMe(idToken);
    setCurrentUserState(me);
    setIsFirebaseAuthenticated(true);
    await fetchUsers(me.id);
    return me;
  };

  const login = async (email: string) => {
    const { firebaseUser, idToken } = await signInWithGooglePopup(email);
    if (firebaseUser.email?.toLowerCase() !== email.trim().toLowerCase()) {
      await signOutFirebase();
      throw new Error('Choose the Google account that matches the email address you entered.');
    }
    setAuthToken(idToken);
    setToken(idToken);
    const user = await campusStayApi.login(idToken);
    setCurrentUserState(user);
    setIsFirebaseAuthenticated(true);
    await fetchUsers(user.id);
  };

  const register = async (data: {
    email: string;
    fullName: string;
    role: string;
    phoneNumber?: string;
    university?: string;
  }) => {
    const { firebaseUser, idToken } = await signInWithGooglePopup(data.email);
    if (firebaseUser.email?.toLowerCase() !== data.email.trim().toLowerCase()) {
      await signOutFirebase();
      throw new Error('Choose the Google account that matches the email address you entered.');
    }
    setAuthToken(idToken);
    setToken(idToken);
    const user = await campusStayApi.register(idToken, {
      fullName: data.fullName,
      role: data.role === 'landlord' ? 'landlord' : 'student',
      phoneNumber: data.phoneNumber,
      university: data.university
    });
    setCurrentUserState(user);
    setIsFirebaseAuthenticated(true);
    await fetchUsers(user.id);
  };

  const logout = async () => {
    try {
      await signOutFirebase();
    } catch {
      // ignore signOut failure if already local
    }
    setAuthToken(null);
    setIsFirebaseAuthenticated(false);
    const student = allUsers.find((u) => u.role === 'student') || DEFAULT_EVAL_USER;
    setCurrentUserState(student);
    setToken('');
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        token,
        allUsers,
        isFirebaseAuthenticated,
        setCurrentUser,
        switchUserRole,
        switchUserById,
        signInWithGoogle,
        login,
        register,
        logout,
        refreshUsers: () => fetchUsers()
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
