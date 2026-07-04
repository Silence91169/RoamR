"use client";

import Image from "next/image";
import Link from "next/link";

export default function MemorySection() {
  return (
    <section className="relative w-full h-[50vh] min-h-[450px] flex flex-col justify-between bg-white text-[#0F172A] overflow-hidden border-t border-slate-100 py-6">

      {/* Background Image containing the pre-rendered 3D assets on left & right */}
      <div className="absolute inset-0 z-0 opacity-100 pointer-events-none select-none">
        <Image
          src="/assets/memory.jpeg"
          alt="Memorable Journeys Background"
          fill
          priority
          className="object-cover object-center w-full h-full"
          sizes="100vw"
        />
        {/* Soft fading overlays for blending edges */}
        <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white/10" />
      </div>

      {/* Top spacing element to balance flex column */}
      <div className="h-1 z-10" />

      {/* Centered Main Content */}
      <div className="mx-auto w-full max-w-[1440px] px-6 z-10 relative flex flex-col items-center justify-center text-center">

        {/* Serif Heading */}
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-wider text-[#062C30] font-serif uppercase">
          Memorable Journeys
        </h2>

        {/* Sans-Serif Subheading */}
        <h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-[#0A2540] tracking-tight mt-1 mb-4">
          Curated Trip Planning
        </h3>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md leading-relaxed mb-6">
          Collaborate on detailed itineraries, discover unique experiences, and build lasting memories with friends.
        </p>

        {/* Double-row overlapping travelers avatars */}
        <div className="flex flex-col items-center gap-2 mb-8">
          {/* Top Row: 7 Avatars */}
          <div className="flex -space-x-2">
            {[
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=100&auto=format&fit=crop",
            ].map((src, i) => (
              <div key={i} className="relative w-10 h-10 rounded-full border-2 border-white overflow-hidden shadow-sm">
                <Image
                  src={src}
                  alt={`Traveler ${i + 1}`}
                  width={40}
                  height={40}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>

          {/* Bottom Row: 5 Avatars */}
          <div className="flex -space-x-2">
            {[
              "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=100&auto=format&fit=crop",
              "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?q=80&w=100&auto=format&fit=crop",
            ].map((src, i) => (
              <div key={i} className="relative w-10 h-10 rounded-full border-2 border-white overflow-hidden shadow-sm">
                <Image
                  src={src}
                  alt={`Traveler ${i + 8}`}
                  width={40}
                  height={40}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-center gap-4">
          <Link
            href="#"
            className="rounded-full bg-[#062C30] px-7 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#041d20] transition duration-200"
          >
            Read More
          </Link>
          <Link
            href="#"
            className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#0A2540] border border-slate-200 shadow-sm hover:bg-slate-50 transition duration-200"
          >
            Start Planning
          </Link>
        </div>
      </div>

      {/* Bottom Right detail tag */}
      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-20 z-10 relative flex justify-end">
        <div className="flex items-center gap-3">
          <div className="w-10 h-[1px] bg-slate-300" />
          <span className="text-[9px] tracking-widest text-slate-400 font-bold uppercase select-none">
            Travel Made Personal
          </span>
        </div>
      </div>

    </section>
  );
}
