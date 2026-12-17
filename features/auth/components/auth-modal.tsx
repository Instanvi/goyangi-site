"use client";

import { useEffect } from "react";
import { Drawer } from "vaul";
import { X } from "@phosphor-icons/react";
import { useAuthStore } from "@/store/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { useIsDesktop } from "@/lib/hooks/use-media-query";

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal } = useAuthStore();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  if (isDesktop) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sign in to Goyanki"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          onClick={closeAuthModal}
          className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        />
        <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border/50 bg-card p-6 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.18)] sm:p-8">
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} weight="bold" />
          </button>
          <AuthForm onSuccess={closeAuthModal} redirectToAccount={false} />
        </div>
      </div>
    );
  }

  return (
    <Drawer.Root
      open={isAuthModalOpen}
      onOpenChange={(open) => {
        if (!open) closeAuthModal();
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs" />
        <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-2xl border-t border-border/50 bg-card shadow-[0_-8px_32px_-8px_rgba(15,23,42,0.12)]">
          <div className="relative">
            <div className="mx-auto my-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign in dialog"
              className="absolute right-3 top-2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X size={18} weight="bold" />
            </button>
          </div>
          <Drawer.Title className="sr-only">Sign in to Goyanki</Drawer.Title>
          <div className="overflow-y-auto px-5 pb-6 pt-1 sm:px-6">
            <AuthForm onSuccess={closeAuthModal} redirectToAccount={false} />
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
