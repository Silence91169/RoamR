"use server";

import { saveEmail } from "@/lib/waitlist";

export type WaitlistState = {
  status: "idle" | "joined" | "error";
  message?: string;
  email?: string;
};

export async function joinWaitlist(
  _previous: WaitlistState,
  form: FormData,
): Promise<WaitlistState> {
  // Hidden from people; only bots fill it in.
  if (form.get("website")) return { status: "joined" };

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      status: "error",
      message: "Enter a full email address, like name@example.com.",
      email,
    };
  }
  if (await saveEmail(email)) return { status: "joined" };
  return {
    status: "error",
    message: "That didn’t save. Check your connection and try again.",
    email,
  };
}
