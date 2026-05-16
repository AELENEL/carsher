import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@carssharekg/shared-types';
import { setAccessToken } from '@/api/client';

interface AuthState {
  user: User | null;
  setUser: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user, token) => {
        setAccessToken(token);
        set({ user });
      },
      logout: () => {
        setAccessToken(null);
        set({ user: null });
      },
    }),
    { name: 'auth-store', partialize: (s) => ({ user: s.user }) }
  )
);
