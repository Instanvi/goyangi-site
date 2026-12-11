"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  DeviceMobile,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import { sendPhoneOtp, signInWithGoogle, verifyPhoneOtp } from "@/lib/api/auth";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn, isValidCameroonPhone } from "@/lib/utils";

interface AuthFormProps {
  onSuccess?: () => void;
  redirectToAccount?: boolean;
}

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
  const [phone, setPhone] = useState("+237 6");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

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
      const callbackURL = `${window.location.origin}/${locale}/account`;
      const res = await signInWithGoogle(callbackURL);
      if (!res.redirected && res.demoUser) {
        setSession(res.demoUser, true);
        toast.success(t("demoSignedIn"));
        onSuccess?.();
        if (redirectToAccount) {
          router.push(`/${locale}/account`);
        }
      }
    } catch {
      setErrorMsg(t("googleError"));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidCameroonPhone(phone)) {
      setErrorMsg(t("invalidPhone"));
      return;
    }
    setPhoneLoading(true);
    try {
      const res = await sendPhoneOtp(phone);
      setStep("otp");
      setResendSeconds(30);
      setOtpDigits(["", "", "", "", "", ""]);
      toast.success(res.isOfflineDemo ? res.message : t("otpSent"));
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    } catch {
      setErrorMsg(t("otpSendError"));
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    if (code.length !== 6) {
      setErrorMsg(t("enterSixDigits"));
      return;
    }
    setErrorMsg(null);
    setVerifyLoading(true);
    try {
      const res = await verifyPhoneOtp(phone, code);
      setSession(res.user, res.isOfflineDemo);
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
        handleVerifyOtp(chars.join(""));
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
        handleVerifyOtp(fullCode);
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
      {/* Brand Badge + Heading */}
      <div className="flex flex-col items-center text-center">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
          <Bus size={22} weight="fill" aria-hidden="true" />
        </span>
        <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          {step === "phone" ? t("title") : t("verifyTitle")}
        </h2>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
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
            {/* Google OAuth Button using shared Button component */}
            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              loading={googleLoading}
              disabled={phoneLoading}
              onClick={handleGoogleSignIn}
              className="border border-border bg-card font-semibold text-foreground shadow-xs hover:bg-muted dark:bg-neutral-900 dark:hover:bg-neutral-800"
            >
              {!googleLoading && <GoogleIcon />}
              <span>{t("continueWithGoogle")}</span>
            </Button>

            {/* Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-1 border-t border-border" />
              <span className="px-3 text-xs font-medium text-muted-foreground">
                {t("orPhone")}
              </span>
              <div className="flex-1 border-t border-border" />
            </div>

            {/* Phone Number Form using shared Label, Input & Button */}
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="auth-phone" className="font-semibold text-foreground">
                  {t("phoneLabel")}
                </Label>
                <div className="relative">
                  <DeviceMobile
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="auth-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+237 6XX XXX XXX"
                    error={Boolean(errorMsg)}
                    className="tabular-nums h-12 rounded-xl pl-10 text-base"
                  />
                </div>
              </div>

              {errorMsg && (
                <Alert variant="destructive" className="py-2.5">
                  <WarningCircle size={16} weight="fill" />
                  <AlertDescription className="text-xs font-medium">
                    {errorMsg}
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={phoneLoading}
                disabled={googleLoading}
                className="rounded-xl bg-primary-500 font-semibold hover:bg-primary-600"
              >
                <span>{t("sendCode")}</span>
                {!phoneLoading && <ArrowRight size={16} weight="bold" aria-hidden="true" />}
              </Button>
            </form>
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
            {/* 6-digit OTP boxes */}
            <div className="flex justify-center gap-2 sm:gap-2.5">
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
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={cn(
                    "tabular-nums h-12 w-11 rounded-xl border-2 bg-background text-center font-heading text-lg font-bold text-foreground outline-none transition-colors sm:h-13 sm:w-12",
                    digit
                      ? "border-primary-500 bg-primary-50/40 dark:bg-primary-950/30"
                      : "border-border focus:border-primary-500"
                  )}
                />
              ))}
            </div>

            {errorMsg && (
              <Alert variant="destructive" className="py-2.5">
                <WarningCircle size={16} weight="fill" />
                <AlertDescription className="text-xs font-medium">
                  {errorMsg}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="button"
              size="lg"
              fullWidth
              loading={verifyLoading}
              disabled={otpDigits.join("").length < 6}
              onClick={() => handleVerifyOtp()}
              className="rounded-xl bg-primary-500 font-semibold hover:bg-primary-600"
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
                disabled={resendSeconds > 0 || phoneLoading}
                onClick={handleSendOtp}
                className="px-2 text-xs font-semibold"
              >
                {resendSeconds > 0
                  ? t("resendIn", { seconds: resendSeconds })
                  : t("resendCode")}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trust Cue */}
      <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
        <ShieldCheck size={15} weight="fill" className="text-emerald-600" />
        <span>{t("trustNote")}</span>
      </div>
    </div>
  );
}
