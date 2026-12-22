import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  wishlistIds: string[];
  login: (payload: { email: string; password: string; rememberMe?: boolean }) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
    acceptTerms: boolean;
  }) => Promise<User>;
  googleLogin: (idToken: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  toggleWishlist: (packageId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  const loadWishlist = useCallback(async () => {
    try {
      const { data } = await api.get('/wishlist');
      setWishlistIds((data.packages || []).map((p: { _id: string }) => p._id));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('ww_token');
    if (!token) {
      setUser(null);
      setWishlistIds([]);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      await loadWishlist();
    } catch {
      localStorage.removeItem('ww_token');
      setUser(null);
      setWishlistIds([]);
    } finally {
      setLoading(false);
    }
  }, [loadWishlist]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (payload: { email: string; password: string; rememberMe?: boolean }) => {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('ww_token', data.token);
    setUser(data.user);
    await loadWishlist();
    return data.user as User;
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
    acceptTerms: boolean;
  }) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('ww_token', data.token);
    setUser(data.user);
    setWishlistIds([]);
    return data.user as User;
  };

  const googleLogin = async (idToken: string) => {
    const { data } = await api.post('/auth/google', { idToken });
    localStorage.setItem('ww_token', data.token);
    setUser(data.user);
    await loadWishlist();
    return data.user as User;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('ww_token');
      setUser(null);
      setWishlistIds([]);
    }
  };

  const toggleWishlist = async (packageId: string) => {
    const { data } = await api.post(`/wishlist/${packageId}`);
    setWishlistIds(data.packageIds || []);
    return Boolean(data.wishlisted);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        wishlistIds,
        login,
        register,
        googleLogin,
        logout,
        refreshUser,
        toggleWishlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
