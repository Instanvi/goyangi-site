"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { setAuthToken } from "@/lib/auth-token";
import type { AccountUser } from "@/lib/types";

interface AuthState {
  user: AccountUser | null;
  token: string | null;
  isOfflineDemo: boolean;
  isAuthModalOpen: boolean;

  openAuthModal: () => void;
  closeAuthModal: () => void;
  setSession: (
    user: AccountUser,
    isOfflineDemo?: boolean,
    token?: string | null
  ) => void;
  updateUser: (patch: Partial<AccountUser>) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isOfflineDemo: false,
      isAuthModalOpen: false,

      openAuthModal: () => set({ isAuthModalOpen: true }),
      closeAuthModal: () => set({ isAuthModalOpen: false }),
      setSession: (user, isOfflineDemo = false, token) =>
        set((state) => {
          const nextToken = token === undefined ? state.token : token;
          setAuthToken(nextToken);
          return {
            user,
            token: nextToken,
            isOfflineDemo,
            isAuthModalOpen: false,
          };
        }),
      updateUser: (patch) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...patch } : null,
        })),
      clearSession: () => {
        setAuthToken(null);
        set({ user: null, token: null, isOfflineDemo: false });
      },
    }),
    {
      name: "goyangi-auth-session",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isOfflineDemo: state.isOfflineDemo,
      }),
      onRehydrateStorage: () => (state) => {
        setAuthToken(state?.token ?? null);
      },
    }
  )
);
