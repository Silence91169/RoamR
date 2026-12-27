import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What the Roamr website stores, and why.",
};

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 leading-relaxed text-ink-soft md:py-24">
      <Link href="/" className="font-semibold text-path-deep underline underline-offset-4">
        Back to Roamr
      </Link>
      <h1 className="mt-10 mb-6 text-4xl font-extrabold tracking-tight text-night">
        Privacy on this website
      </h1>
      <p>
        This page covers the Roamr website only. The app will have its own
        policy, including how it handles your location, before it launches.
      </p>
      <h2 className="mt-10 mb-2 text-xl font-bold text-night">What we store</h2>
      <p>
        If you join the waitlist, we store your email address and the time you
        joined. We don’t ask for anything else, and this website never asks for
        your location.
      </p>
      <h2 className="mt-10 mb-2 text-xl font-bold text-night">What we use it for</h2>
      <p>
        We use your email address to tell you when Roamr is ready to try. We
        don’t sell it.
      </p>
      <h2 className="mt-10 mb-2 text-xl font-bold text-night">Who processes it</h2>
      <p>
        The waitlist is stored with Supabase and the website is hosted by
        Vercel, which keeps standard server logs. We don’t use advertising or
        analytics cookies.
      </p>
      <h2 className="mt-10 mb-2 text-xl font-bold text-night">Leaving the list</h2>
      <p>Reply to any email we send you and we’ll delete your address.</p>
    </main>
  );
}
