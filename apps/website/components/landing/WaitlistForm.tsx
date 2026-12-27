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
      <p role="status" className="mt-8 text-2xl font-semibold">
        You’re on the list. We’ll email you when Roamr is ready to try.
      </p>
    );
  }

  return (
    <form action={action} noValidate className="mt-8 w-full max-w-lg">
      <label htmlFor="email" className="mb-1.5 block text-lg font-semibold">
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
          className="h-14 min-w-0 shrink-0 sm:flex-1 sm:shrink rounded-md border-2 border-night bg-white px-4 text-lg"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-14 rounded-md bg-night px-6 text-lg font-semibold text-white transition-colors hover:bg-[#2b3a48] disabled:opacity-70"
        >
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.status === "error" ? (
        <p id="email-error" role="alert" className="mt-3 text-lg font-semibold">
          {state.message}
        </p>
      ) : (
        <p id="email-note" className="mt-3">
          We’ll only use it to tell you about Roamr.{" "}
          <a href="/privacy" className="underline underline-offset-4">
            Privacy
          </a>
        </p>
      )}
    </form>
  );
}
