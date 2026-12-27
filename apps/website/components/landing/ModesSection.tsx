"use client";

import { useState } from "react";
import PhoneMap, { type Mode } from "./PhoneMap";

const modes: { id: Mode; name: string; text: string }[] = [
  {
    id: "solo",
    name: "Solo",
    text: "See other travellers near you on the same route. Tap one to see where they’re headed, then say hello.",
  },
  {
    id: "group",
    name: "Group",
    text: "Start a group, invite friends with a link, and watch everyone move on one shared map. No more “where are you?” calls.",
  },
];

export default function ModesSection() {
  const [mode, setMode] = useState<Mode>("solo");

  return (
    <section id="modes" className="bg-mist py-20 md:py-28">
      <div className="mx-auto grid max-w-[1120px] items-center gap-8 px-5 md:grid-cols-[1fr_auto] md:gap-20 md:px-10">
        <div>
          <h2 className="max-w-md text-4xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
            Go alone or go as a group
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            One map, two ways to use it. Pick one and try it.
          </p>
          <fieldset className="mt-8 grid max-w-lg grid-cols-2 gap-3 md:grid-cols-1">
            <legend className="sr-only">Map mode</legend>
            {modes.map((m) => (
              <label
                key={m.id}
                className="cursor-pointer rounded-2xl border-2 border-night/15 p-4 md:p-5 transition-colors has-checked:border-path has-checked:bg-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-sky"
              >
                <span className="flex items-center gap-3 text-xl font-bold">
                  <input
                    type="radio"
                    name="mode"
                    value={m.id}
                    checked={mode === m.id}
                    onChange={() => setMode(m.id)}
                    className="size-5 accent-path focus-visible:outline-none"
                  />
                  {m.name}
                </span>
                <span className="mt-2 hidden leading-relaxed md:block text-ink-soft">{m.text}</span>
              </label>
            ))}
          </fieldset>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft md:hidden">
            {modes.find((m) => m.id === mode)?.text}
          </p>
        </div>
        <div className="flex justify-center">
          <PhoneMap mode={mode} />
        </div>
      </div>
    </section>
  );
}
