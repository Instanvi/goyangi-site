"use client";

import { redirect } from "next/navigation";
import { useLocale } from "next-intl";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAuthStore } from "@/store/auth";

export default function LoginPage() {
  const locale = useLocale();
  const user = useAuthStore((s) => s.user);

  if (user) {
    redirect(`/${locale}/account`);
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-border/50 bg-card p-6 sm:p-8 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)]">
        <AuthForm redirectToAccount />
      </div>
    </main>
  );
}
