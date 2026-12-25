"use client";

import { useEffect, useRef, useState, type BaseSyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  WarningCircle,
} from "@phosphor-icons/react";
import { sendPhoneOtp, signInWithGoogle, verifyPhoneOtp } from "@/lib/api/auth";
import { GOOGLE_CALLBACK_URL } from "@/lib/client-api";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { BrandMark } from "@/components/brand/BrandMark";
import { PhoneInput } from "@/components/ui/phone-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn, isValidPhone } from "@/lib/utils";

interface AuthFormProps {
  onSuccess?: () => void;
  redirectToAccount?: boolean;
}

const phoneSchema = z.object({
  phone: z.string().refine(isValidPhone, "Enter a valid Cameroon phone number"),
});

const otpSchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});

type PhoneValues = z.infer<typeof phoneSchema>;

function GoogleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export function AuthForm({
  onSuccess,
  redirectToAccount = true,
}: AuthFormProps) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const phoneForm = useForm<PhoneValues>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: "" },
  });

  const phone = useWatch({ control: phoneForm.control, name: "phone" });

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const callbackURL = `${GOOGLE_CALLBACK_URL}/${locale}/account`;
      await signInWithGoogle(callbackURL);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("googleError"));
      setGoogleLoading(false);
    }
  };

  const handleSendOtp = (event?: BaseSyntheticEvent) =>
    phoneForm.handleSubmit(async (values) => {
      setErrorMsg(null);
      try {
        const res = await sendPhoneOtp(values.phone);
        setStep("otp");
        setResendSeconds(30);
        setOtpDigits(["", "", "", "", "", ""]);
        toast.success(res.isOfflineDemo ? res.message : t("otpSent"));
        setTimeout(() => otpRefs.current[0]?.focus(), 80);
      } catch {
        setErrorMsg(t("otpSendError"));
      }
    })(event);

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    const parsed = otpSchema.safeParse({ code });
    if (!parsed.success) {
      setErrorMsg(t("enterSixDigits"));
      return;
    }
    setErrorMsg(null);
    setVerifyLoading(true);
    try {
      const res = await verifyPhoneOtp(phone, parsed.data.code);
      setSession(res.user, res.isOfflineDemo, res.token);
      toast.success(res.isOfflineDemo ? t("demoSignedIn") : t("signedInSuccess"));
      onSuccess?.();
      if (redirectToAccount) {
        router.push(`/${locale}/account`);
      }
    } catch {
      setErrorMsg(t("invalidOtp"));
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        void handleVerifyOtp(chars.join(""));
      }
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    } else {
      const fullCode = next.join("");
      if (fullCode.length === 6) {
        void handleVerifyOtp(fullCode);
      }
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center overflow-hidden rounded-full bg-primary-500">
            <BrandMark onBrand className="h-6 w-6" />
          </span>
          <span className="font-heading text-lg font-medium tracking-tight text-foreground">
            Goyanki
          </span>
        </span>
        <h1 className="mt-6 font-heading text-[22px] font-medium leading-tight tracking-tight text-foreground sm:text-[24px]">
          {step === "phone" ? t("title") : t("verifyTitle")}
        </h1>
        <p className="mt-2 max-w-[18rem] text-sm leading-relaxed text-muted-foreground">
          {step === "phone" ? t("subtitle") : t("verifySubtitle", { phone })}
        </p>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === "phone" ? (
          <motion.div
            key="phone-step"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-6 space-y-4"
          >
            <Button
              type="button"
              variant="secondary"
              fullWidth
              loading={googleLoading}
              disabled={phoneForm.formState.isSubmitting || googleLoading}
              onClick={() => void handleGoogleSignIn()}
              className="h-11 border border-border bg-card text-sm font-medium text-foreground hover:bg-muted dark:bg-neutral-900 dark:hover:bg-neutral-800"
            >
              {!googleLoading && <GoogleIcon />}
              <span>{t("continueWithGoogle")}</span>
            </Button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-border" />
              <span className="px-3 text-xs font-normal text-muted-foreground">
                {t("orPhone")}
              </span>
              <div className="flex-1 border-t border-border" />
            </div>

            <Form {...phoneForm}>
              <form
                onSubmit={handleSendOtp}
                className="space-y-3"
                noValidate
              >
                <FormField
                  control={phoneForm.control}
                  name="phone"
                  render={({ field, fieldState }) => (
                    <FormItem>
                      <FormLabel className="font-normal text-foreground">
                        {t("phoneLabel")}
                      </FormLabel>
                      <FormControl>
                        <PhoneInput
                          id="auth-phone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          error={Boolean(fieldState.error) || Boolean(errorMsg && step === "phone")}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {errorMsg && step === "phone" && !phoneForm.formState.errors.phone && (
                  <Alert variant="destructive" className="py-2.5">
                    <WarningCircle size={16} weight="fill" />
                    <AlertDescription className="text-xs font-medium">
                      {errorMsg}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  fullWidth
                  loading={phoneForm.formState.isSubmitting}
                  disabled={googleLoading || phoneForm.formState.isSubmitting}
                  className="h-11 rounded-md bg-primary-500 text-sm font-medium hover:bg-primary-600"
                >
                  <span>{t("sendCode")}</span>
                  {!phoneForm.formState.isSubmitting && (
                    <ArrowRight size={16} weight="bold" aria-hidden="true" />
                  )}
                </Button>
              </form>
            </Form>
          </motion.div>
        ) : (
          <motion.div
            key="otp-step"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="mt-6 space-y-4"
          >
            <div className="flex justify-center gap-2 sm:gap-2.5" role="group" aria-label={t("verifyTitle")}>
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={6}
                  value={digit}
                  aria-label={`Digit ${idx + 1}`}
                  disabled={verifyLoading}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={cn(
                    "tabular-nums h-12 w-11 rounded-xl border-2 bg-background text-center font-heading text-lg font-medium text-foreground outline-none transition-colors sm:h-13 sm:w-12 disabled:opacity-60",
                    errorMsg && step === "otp"
                      ? "border-error-500"
                      : digit
                        ? "border-primary-500 bg-primary-50/40 dark:bg-primary-950/30"
                        : "border-border focus:border-primary-500"
                  )}
                />
              ))}
            </div>

            {errorMsg && (
              <Alert variant="destructive" className="py-2.5" role="alert">
                <WarningCircle size={16} weight="fill" />
                <AlertDescription className="text-xs font-medium">
                  {errorMsg}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="button"
              fullWidth
              loading={verifyLoading}
              disabled={otpDigits.join("").length < 6 || verifyLoading}
              onClick={() => void handleVerifyOtp()}
              className="h-11 rounded-md bg-primary-500 text-sm font-medium hover:bg-primary-600"
            >
              <span>{t("verifyAndSignIn")}</span>
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep("phone");
                  setErrorMsg(null);
                }}
                className="px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft size={14} weight="bold" />
                <span>{t("changePhone")}</span>
              </Button>

              <Button
                type="button"
                variant="link"
                size="sm"
                disabled={resendSeconds > 0 || phoneForm.formState.isSubmitting}
                onClick={() => void handleSendOtp()}
                className="px-2 text-xs font-medium"
              >
                {resendSeconds > 0
                  ? t("resendIn", { seconds: resendSeconds })
                  : t("resendCode")}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
