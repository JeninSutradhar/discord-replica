const SESSION_KEY = "dc-session";

export function hasSession(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(SESSION_KEY) === "1";
}

export function setSession(): void {
  localStorage.setItem(SESSION_KEY, "1");
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
