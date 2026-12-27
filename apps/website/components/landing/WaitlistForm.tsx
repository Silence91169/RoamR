"use client";

import { useActionState, useEffect, useRef } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions";

const initial: WaitlistState = { status: "idle" };

export default function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.status === "error") input.current?.focus();
  }, [state]);

  if (state.status === "joined") {
    return (
      <p role="status" className="mt-8 rounded-2xl bg-night px-6 py-5 text-lg font-semibold text-white">
        You’re on the list. We’ll email you when Roamr is ready to try.
      </p>
    );
  }

  return (
    <form action={action} noValidate className="mt-8 w-full max-w-md text-left">
      <label htmlFor="email" className="mb-2 block font-semibold">
        Email address
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          ref={input}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          defaultValue={state.email}
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "email-error" : "email-note"}
          className="h-14 min-w-0 shrink-0 sm:flex-1 sm:shrink rounded-full border-2 border-[#6b7a88] bg-white px-6 text-base aria-invalid:border-[#b3401a]"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-14 rounded-full bg-trail px-7 font-bold transition-colors hover:bg-[#ff8155] disabled:opacity-70"
        >
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.status === "error" ? (
        <p id="email-error" role="alert" className="mt-3 font-semibold text-[#a13512]">
          {state.message}
        </p>
      ) : (
        <p id="email-note" className="mt-3 text-sm text-ink-soft">
          We’ll only use it to tell you about Roamr.{" "}
          <a href="/privacy" className="underline underline-offset-4">
            Privacy
          </a>
        </p>
      )}
    </form>
  );
}
