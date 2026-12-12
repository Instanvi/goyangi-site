/** In-memory session token so API calls can send it before localStorage persist finishes. */
let memoryToken: string | null = null;

export function getAuthToken(): string | null {
  if (memoryToken) return memoryToken;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("goyangi-auth-session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { token?: string | null } };
    memoryToken = parsed?.state?.token || null;
    return memoryToken;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  memoryToken = token || null;
}
