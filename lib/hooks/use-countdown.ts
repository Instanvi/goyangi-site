"use client";

import { useEffect, useState } from "react";

/**
 * Live 1-second countdown returning remaining seconds until `expiresAt`,
 * or `null` when no target timestamp is provided.
 */
export function useCountdown(
  expiresAt?: string | number | Date | null
): number | null {
  const targetMs =
    expiresAt == null
      ? null
      : expiresAt instanceof Date
        ? expiresAt.getTime()
        : typeof expiresAt === "number"
          ? expiresAt
          : new Date(expiresAt).getTime();
  const validTargetMs =
    targetMs != null && Number.isFinite(targetMs) ? targetMs : null;

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (validTargetMs == null) return;
    const immediate = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearTimeout(immediate);
      clearInterval(id);
    };
  }, [validTargetMs]);

  if (validTargetMs == null) return null;
  return Math.max(0, Math.floor((validTargetMs - nowMs) / 1000));
}
