"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Drawer } from "vaul";
import {
  CheckCircle,
  PencilSimple,
  SignOut,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import { signOutAccount, updateAccountProfile } from "@/lib/api/auth";
import type { AccountUser } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useIsDesktop } from "@/lib/hooks/use-media-query";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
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

function EditProfileForm({
  user,
  onClose,
  onSaved,
}: {
  user: AccountUser;
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const t = useTranslations("account");
  const form = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user.name },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const res = await updateAccountProfile(values.name);
      onSaved(res.user.name);
      toast.success(t("profileUpdated"));
      onClose();
    } catch {
      toast.error(t("profileUpdateError"));
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-black">
                {t("nameLabel")}
              </FormLabel>
              <FormControl>
                <Input
                  type="text"
                  autoFocus
                  autoComplete="name"
                  className="h-12 rounded-lg"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {(user.email || user.phoneNumber) && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/40 px-3 py-3 text-sm text-neutral-600">
            {user.email ? (
              <p className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-black">{t("emailLabel")}</span>
                <span>{user.email}</span>
                {user.emailVerified ? (
                  <CheckCircle
                    size={14}
                    weight="fill"
                    className="text-emerald-600"
                    aria-hidden="true"
                  />
                ) : null}
              </p>
            ) : null}
            {user.phoneNumber ? (
              <p className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-black">{t("phoneLabel")}</span>
                <span className="tabular-nums">{user.phoneNumber}</span>
                {user.phoneNumberVerified ? (
                  <CheckCircle
                    size={14}
                    weight="fill"
                    className="text-emerald-600"
                    aria-hidden="true"
                  />
                ) : null}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {t("contactReadOnlyHint")}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            loading={form.formState.isSubmitting}
            className="h-11 flex-1 rounded-lg bg-primary-500 font-medium text-white hover:bg-primary-600"
          >
            {t("saveProfile")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-11 flex-1 rounded-lg font-medium text-black"
          >
            {t("cancelEdit")}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function EditProfileModal({
  open,
  user,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: AccountUser;
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const t = useTranslations("account");
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  if (isDesktop) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeEditProfile")}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} weight="bold" />
          </button>
          <h2
            id="edit-profile-title"
            className="pr-10 font-heading text-lg font-bold text-foreground"
          >
            {t("editProfileTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("editProfileSubtitle")}
          </p>
          <div className="mt-5">
            <EditProfileForm user={user} onClose={onClose} onSaved={onSaved} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs" />
        <Drawer.Content className="pb-safe fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-2xl bg-card shadow-2xl">
          <div className="mx-auto my-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="overflow-y-auto px-5 pb-6 pt-1">
            <Drawer.Title className="font-heading text-lg font-bold text-foreground">
              {t("editProfileTitle")}
            </Drawer.Title>
            <Drawer.Description className="mt-1 text-sm text-muted-foreground">
              {t("editProfileSubtitle")}
            </Drawer.Description>
            <div className="mt-5">
              <EditProfileForm
                user={user}
                onClose={onClose}
                onSaved={onSaved}
              />
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function AccountProfileHeader({
  user,
  isOfflineDemo = false,
}: AccountProfileHeaderProps) {
  const t = useTranslations("account");
  const { updateUser, clearSession } = useAuthStore();
  const [editOpen, setEditOpen] = useState(false);

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOutAccount();
    clearSession();
    toast.info(t("signedOut"));
  };

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-500 font-heading text-lg font-extrabold text-white shadow-xs">
              {initials || <UserCircle size={28} />}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-heading text-xl font-extrabold text-foreground">
                  {user.name}
                </h1>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  aria-label={t("editProfile")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <PencilSimple size={15} weight="bold" />
                  <span className="hidden sm:inline">{t("editProfile")}</span>
                </button>
              </div>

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

      <EditProfileModal
        open={editOpen}
        user={user}
        onClose={() => setEditOpen(false)}
        onSaved={(name) => updateUser({ name })}
      />
    </>
  );
}
