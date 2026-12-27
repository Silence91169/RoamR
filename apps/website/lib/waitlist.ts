import "server-only";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

/** False until the database is connected; the page then hides the form. */
export const waitlistOpen = Boolean(url && key);

/** Saves an email. Signing up twice counts as success, so we never reveal who is on the list. */
export async function saveEmail(email: string): Promise<boolean> {
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/rest/v1/waitlist`, {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok || res.status === 409) return true;
    console.error("Waitlist insert failed", res.status, await res.text());
  } catch (error) {
    console.error("Waitlist insert failed", error);
  }
  return false;
}
