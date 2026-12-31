/** Same shapes as core's `support-refs.ts`. Core decides; this only drives the preview. */
const CODE_IN_TEXT =
  /(?<![A-Z0-9_-])(BK-[A-Z0-9]{6}|IT-[A-Z0-9]{6}|TKT_[A-F0-9]{10}|[A-Z][A-Z0-9]{1,7}-[A-Z0-9]{8}-[A-Z0-9])(?![A-Z0-9_-])/gi;

export const MAX_REFS = 3;

export function detectCodes(text: string): string[] {
  const codes = Array.from(text.matchAll(CODE_IN_TEXT), (m) => m[1].toUpperCase());
  return [...new Set(codes)].slice(0, MAX_REFS);
}

/** An unknown code gets a "can't show" card only when it is clearly ours. */
export function isCertainlyOurs(code: string): boolean {
  return /^(BK-[A-Z0-9]{6}$|IT-[A-Z0-9]{6}$|TKT[-_])/i.test(code);
}
