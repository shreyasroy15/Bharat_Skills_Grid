import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api, setAccessToken, getAccessToken } from '../services/api';
import type { AuthUser, SupportedLanguage } from '../types';

interface ProfileBundle {
  user: AuthUser;
  workerProfile: Record<string, any> | null;
  clientProfile: Record<string, any> | null;
  skills: Array<{ skillId: number; slug: string; nameEn: string; nameBn?: string; nameHi?: string; proficiency: string }>;
  badges: Array<{ id: number; slug: string; nameEn: string; tier: string; criteriaSummary: string; awardedReason: string; awardedAt: string }>;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: ProfileBundle | null;
  loading: boolean;
  viewMode: 'worker' | 'client';
  setViewMode: (mode: 'worker' | 'client') => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: Record<string, unknown>) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  changeLanguage: (lang: SupportedLanguage) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [profile, setProfile] = useState<ProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewModeState] = useState<'worker' | 'client'>(() => {
    const saved = localStorage.getItem('bsg_view_mode');
    return saved === 'client' ? 'client' : 'worker';
  });

  const refreshProfile = useCallback(async () => {
    try {
      const res = await api.get('/users/me');
      const data = res.data.data as ProfileBundle;
      setProfile(data);
      if (data.user.role === 'worker' || data.user.role === 'client') {
        setViewModeState(data.user.activeViewRole === 'client' ? 'client' : data.user.role);
      }
      if (data.user.preferredLanguage) {
        i18n.changeLanguage(data.user.preferredLanguage);
        localStorage.setItem('bsg_lang', data.user.preferredLanguage);
      }
    } catch {
      setProfile(null);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  }, [i18n]);

  useEffect(() => {
    if (getAccessToken()) {
      refreshProfile();
    } else {
      // Check cookie session silently
      api
        .get('/users/me')
        .then((res) => {
          setProfile(res.data.data);
        })
        .catch(() => {
          setProfile(null);
        })
        .finally(() => setLoading(false));
    }
  }, [refreshProfile]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post('/auth/login', { email, password });
    const { user, accessToken } = res.data.data;
    setAccessToken(accessToken);
    await refreshProfile();
    return user;
  };

  const register = async (payload: Record<string, unknown>): Promise<AuthUser> => {
    const res = await api.post('/auth/register', payload);
    const { user, accessToken } = res.data.data;
    setAccessToken(accessToken);
    await refreshProfile();
    return user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setProfile(null);
    }
  };

  const setViewMode = (mode: 'worker' | 'client') => {
    setViewModeState(mode);
    localStorage.setItem('bsg_view_mode', mode);
    if (profile?.user && profile.user.role !== 'admin') {
      api.patch('/users/me', { activeViewRole: mode }).catch(() => {});
    }
  };

  const changeLanguage = async (lang: SupportedLanguage) => {
    await i18n.changeLanguage(lang);
    localStorage.setItem('bsg_lang', lang);
    if (profile?.user) {
      await api.patch('/users/me', { preferredLanguage: lang }).catch(() => {});
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: profile?.user ?? null,
        profile,
        loading,
        viewMode,
        setViewMode,
        login,
        register,
        logout,
        refreshProfile,
        changeLanguage,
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
