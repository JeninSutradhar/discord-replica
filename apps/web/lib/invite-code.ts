/** Matches `app.generate_invite_code` alphabet (no ambiguous 0/O/1/l/I). */
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateInviteCode(length = 8): string {
  let result = "";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < length; i++) {
    result += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return result;
}

/** `max_age` of 0 means never expires. */
export function inviteExpiresAt(maxAge: number): string | null {
  if (maxAge === 0) return null;
  return new Date(Date.now() + maxAge * 1000).toISOString();
}
