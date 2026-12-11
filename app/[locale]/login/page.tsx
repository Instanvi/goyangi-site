"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { Bus } from "@phosphor-icons/react";
import { AuthForm } from "@/components/auth/AuthForm";
import { useAuthStore } from "@/store/auth";

export default function LoginPage() {
  const locale = useLocale();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (user) {
      router.replace(`/${locale}/account`);
    }
  }, [user, locale, router]);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-6 flex justify-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500 text-white shadow-sm">
          <Bus size={26} weight="fill" aria-hidden="true" />
        </span>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
        <AuthForm redirectToAccount />
      </div>
    </main>
  );
}
