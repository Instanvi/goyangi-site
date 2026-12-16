"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Check,
  CheckCircle,
  PencilSimple,
  SignOut,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import {
  signOutAccount,
  updateAccountProfile,
} from "@/lib/api/auth";
import type { AccountUser } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const nameSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(80),
});

type NameValues = z.infer<typeof nameSchema>;

interface AccountProfileHeaderProps {
  user: AccountUser;
  isOfflineDemo?: boolean;
}

export function AccountProfileHeader({
  user,
  isOfflineDemo = false,
}: AccountProfileHeaderProps) {
  const t = useTranslations("account");
  const { updateUser, clearSession } = useAuthStore();
  const [editingName, setEditingName] = useState(false);

  const nameForm = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user.name },
  });

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSaveName = nameForm.handleSubmit(async (values) => {
    try {
      const res = await updateAccountProfile(values.name);
      updateUser({ name: res.user.name });
      setEditingName(false);
      toast.success(t("profileUpdated"));
    } catch {
      toast.error(t("profileUpdateError"));
    }
  });

  const handleSignOut = async () => {
    await signOutAccount();
    clearSession();
    toast.info(t("signedOut"));
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-500 font-heading text-lg font-extrabold text-white shadow-xs">
            {initials || <UserCircle size={28} />}
          </div>

          <div className="min-w-0">
            {editingName ? (
              <Form {...nameForm}>
                <form
                  onSubmit={handleSaveName}
                  className="flex flex-wrap items-center gap-2"
                  noValidate
                >
                  <FormField
                    control={nameForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="space-y-0">
                        <FormControl>
                          <Input
                            type="text"
                            {...field}
                            aria-label={t("nameLabel")}
                            autoFocus
                            className="h-9 w-48 rounded-lg border-primary-500 text-sm font-semibold"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={nameForm.formState.isSubmitting}
                    loading={nameForm.formState.isSubmitting}
                    aria-label={t("saveName")}
                    className="h-9 w-9"
                  >
                    <Check size={16} weight="bold" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setEditingName(false)}
                    aria-label={t("cancelEdit")}
                    className="h-9 w-9"
                  >
                    <X size={16} weight="bold" />
                  </Button>
                </form>
              </Form>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="truncate font-heading text-xl font-extrabold text-foreground">
                  {user.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    nameForm.reset({ name: user.name });
                    setEditingName(true);
                  }}
                  aria-label={t("editName")}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <PencilSimple size={15} weight="bold" />
                </button>
              </div>
            )}

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {user.email ? (
                <span className="inline-flex items-center gap-1">
                  <span>{user.email}</span>
                  {user.emailVerified ? (
                    <CheckCircle
                      size={13}
                      weight="fill"
                      className="text-emerald-600"
                      aria-label="Verified email"
                    />
                  ) : null}
                </span>
              ) : null}
              {user.phoneNumber ? (
                <span className="tabular-nums inline-flex items-center gap-1">
                  <span>{user.phoneNumber}</span>
                  {user.phoneNumberVerified ? (
                    <CheckCircle
                      size={13}
                      weight="fill"
                      className="text-emerald-600"
                      aria-label="Verified phone"
                    />
                  ) : null}
                </span>
              ) : null}
              {isOfflineDemo ? (
                <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  Demo mode
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 self-start rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:self-auto"
        >
          <SignOut size={16} weight="bold" />
          <span>{t("signOut")}</span>
        </button>
      </div>
    </section>
  );
}
