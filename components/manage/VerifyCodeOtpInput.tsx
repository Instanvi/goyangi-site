"use client";

import {
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";

export type VerifyCodeKind = "reservation" | "booking";

/** BK- + 6 alnum (UUID slice). */
export const BK_CODE_RE = /^BK-[A-Z0-9]{6}$/;
/** Public ticket slug / QR / verify code: `{PREFIX}-XXXXXXXX-X`. */
export const TKT_CODE_RE =
  /^(?:[A-Z][A-Z0-9]{1,7}-[A-Z0-9]{8}-[A-Z0-9]|TKT_[A-F0-9]{10})$/;

export function isCompleteVerifyCode(kind: VerifyCodeKind, code: string) {
  const normalized = code.trim().toUpperCase();
  return kind === "reservation"
    ? BK_CODE_RE.test(normalized)
    : TKT_CODE_RE.test(normalized);
}

function prefixFor(kind: VerifyCodeKind) {
  return kind === "reservation" ? "BK-" : "TKT-";
}

function slotCount(kind: VerifyCodeKind) {
  // Booking: 8 + 1 around a fixed hyphen (matches TKT-XXXXXXXX-X)
  return kind === "reservation" ? 6 : 9;
}

function parseSlots(kind: VerifyCodeKind, fullCode: string): string[] {
  const prefix = prefixFor(kind);
  const upper = fullCode.trim().toUpperCase();
  const raw = upper.startsWith(prefix) ? upper.slice(prefix.length) : upper;
  const alnum = raw.replace(/[^A-Z0-9]/g, "").slice(0, slotCount(kind));
  const slots = Array.from({ length: slotCount(kind) }, () => "");
  for (let i = 0; i < alnum.length; i += 1) slots[i] = alnum[i]!;
  return slots;
}

function buildCode(kind: VerifyCodeKind, slots: string[]): string {
  const prefix = prefixFor(kind);
  const filled = slots.join("").toUpperCase();
  if (kind === "reservation") return `${prefix}${filled}`;
  // TKT-XXXXXXXX-X
  const head = filled.slice(0, 8);
  const tail = filled.slice(8, 9);
  if (!tail) return `${prefix}${head}`;
  return `${prefix}${head}-${tail}`;
}

interface VerifyCodeOtpInputProps {
  kind: VerifyCodeKind;
  value: string;
  onChange: (fullCode: string) => void;
  onComplete?: (fullCode: string) => void;
  disabled?: boolean;
  error?: boolean;
  id?: string;
}

/**
 * OTP-style entry for BK-/TKT- codes — fixed prefix, one cell per character.
 * Blocks free-text “search anything” entry.
 */
export function VerifyCodeOtpInput({
  kind,
  value,
  onChange,
  onComplete,
  disabled = false,
  error = false,
  id = "verify-code-otp",
}: VerifyCodeOtpInputProps) {
  const count = slotCount(kind);
  const [slots, setSlots] = useState(() => parseSlots(kind, value));
  const [syncedFrom, setSyncedFrom] = useState({ kind, value });
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  if (syncedFrom.kind !== kind || syncedFrom.value !== value) {
    setSyncedFrom({ kind, value });
    setSlots(parseSlots(kind, value));
  }

  const emit = (next: string[]) => {
    setSlots(next);
    const code = buildCode(kind, next);
    onChange(code);
    if (next.every((c) => c.length === 1) && isCompleteVerifyCode(kind, code)) {
      onComplete?.(code);
    }
  };

  const focusAt = (index: number) => {
    const el = refs.current[Math.max(0, Math.min(count - 1, index))];
    el?.focus();
    el?.select();
  };

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cleaned) {
      const next = [...slots];
      next[index] = "";
      emit(next);
      return;
    }

    // Paste / multi-char into one box → fill forward
    const next = [...slots];
    let cursor = index;
    for (const ch of cleaned) {
      if (cursor >= count) break;
      next[cursor] = ch;
      cursor += 1;
    }
    emit(next);
    focusAt(cursor < count ? cursor : count - 1);
  };

  const handleKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !slots[index] && index > 0) {
      e.preventDefault();
      const next = [...slots];
      next[index - 1] = "";
      emit(next);
      focusAt(index - 1);
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusAt(index - 1);
    } else if (e.key === "ArrowRight" && index < count - 1) {
      e.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text");
    emit(parseSlots(kind, text));
    const filled = parseSlots(kind, text).filter(Boolean).length;
    focusAt(Math.min(filled, count - 1));
  };

  const prefix = prefixFor(kind);

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
      <span
        className="inline-flex h-12 items-center rounded-xl border border-border bg-muted/50 px-3 font-heading text-sm font-medium tabular-nums text-foreground"
        aria-hidden="true"
      >
        {prefix}
      </span>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {slots.map((digit, idx) => (
          <div key={`${kind}-${idx}`} className="flex items-center gap-1.5 sm:gap-2">
            {kind === "booking" && idx === 8 ? (
              <span
                className="px-0.5 font-heading text-lg text-muted-foreground"
                aria-hidden="true"
              >
                -
              </span>
            ) : null}
            <input
              ref={(el) => {
                refs.current[idx] = el;
              }}
              id={idx === 0 ? id : undefined}
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              maxLength={count}
              value={digit}
              disabled={disabled}
              aria-label={`Code character ${idx + 1} of ${count}`}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.currentTarget.select()}
              className={cn(
                "tabular-nums h-12 w-10 rounded-xl border-2 bg-background text-center font-heading text-base font-medium text-foreground outline-none transition-colors sm:w-11",
                error
                  ? "border-destructive"
                  : digit
                    ? "border-primary-500 bg-primary-50/40 dark:bg-primary-950/30"
                    : "border-border focus:border-primary-500",
                disabled && "opacity-60"
              )}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
