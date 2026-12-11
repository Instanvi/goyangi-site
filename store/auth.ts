"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccountUser } from "@/lib/types";

interface AuthState {
  user: AccountUser | null;
  isOfflineDemo: boolean;
  isAuthModalOpen: boolean;

  openAuthModal: () => void;
  closeAuthModal: () => void;
  setSession: (user: AccountUser, isOfflineDemo?: boolean) => void;
  updateUser: (patch: Partial<AccountUser>) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isOfflineDemo: false,
      isAuthModalOpen: false,

      openAuthModal: () => set({ isAuthModalOpen: true }),
      closeAuthModal: () => set({ isAuthModalOpen: false }),
      setSession: (user, isOfflineDemo = false) =>
        set({ user, isOfflineDemo, isAuthModalOpen: false }),
      updateUser: (patch) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...patch } : null,
        })),
      clearSession: () => set({ user: null, isOfflineDemo: false }),
    }),
    {
      name: "goyangi-auth-session",
      partialize: (state) => ({
        user: state.user,
        isOfflineDemo: state.isOfflineDemo,
      }),
    }
  )
);
