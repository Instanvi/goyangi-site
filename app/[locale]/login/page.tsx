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
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
        <AuthForm redirectToAccount />
      </div>
    </main>
  );
}
