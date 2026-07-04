"use client";

import Image from "next/image";

export default function ProblemSection() {
  return (
    <section className="relative w-full h-[100vh] min-h-[650px] mb-4 flex flex-col justify-between py-16 md:py-20 bg-black text-white overflow-hidden">

      {/* Background Image */}
      <div className="absolute inset-0 z-0 opacity-100 pointer-events-none select-none">
        <Image
          src="/assets/problem.jpeg"
          alt="The Problem - You got lost, felt unsafe, traveled alone"
          fill
          priority
          className="object-cover object-center w-full h-full"
          sizes="100vw"
        />
        {/* Soft dark radial overlay to blend with content and ensure readability */}
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/80" />
      </div>

      {/* Top Header Section */}
      <div className="flex flex-col items-center z-10">
        <span className="text-xs md:text-sm tracking-[0.35em] font-semibold text-red-500 uppercase select-none">
          The Problem
        </span>
      </div>

      {/* Middle Content List - Left-aligned inside a centered container */}
      <div className="w-full max-w-lg md:max-w-xl mx-auto z-10 px-6 flex flex-col gap-6 md:gap-8 justify-center my-auto">

        {/* Item 1 */}
        <div className="border-l-[3px] border-red-600 pl-5 text-left">
          <h4 className="text-xl md:text-2xl font-normal text-white tracking-tight leading-none">
            You got lost.
          </h4>
          <p className="text-xs md:text-sm text-slate-400 mt-1.5 font-light tracking-wide">
            No signal. No map. No one to ask.
          </p>
        </div>

        {/* Item 2 */}
        <div className="border-l-[3px] border-red-600 pl-5 text-left">
          <h4 className="text-xl md:text-2xl font-normal text-white tracking-tight leading-none">
            You felt unsafe.
          </h4>
          <p className="text-xs md:text-sm text-slate-400 mt-1.5 font-light tracking-wide">
            Alone on an empty road. No one knows where you are.
          </p>
        </div>

        {/* Item 3 */}
        <div className="border-l-[3px] border-red-600 pl-5 text-left">
          <h4 className="text-xl md:text-2xl font-normal text-white tracking-tight leading-none">
            You couldn&apos;t find your people.
          </h4>
          <p className="text-xs md:text-sm text-slate-400 mt-1.5 font-light tracking-wide">
            Scattered group. No coordination. Missed moments.
          </p>
        </div>

        {/* Item 4 */}
        <div className="border-l-[3px] border-red-600 pl-5 text-left">
          <h4 className="text-xl md:text-2xl font-normal text-white tracking-tight leading-none">
            You traveled alone.
          </h4>
          <p className="text-xs md:text-sm text-slate-400 mt-1.5 font-light tracking-wide">
            Not by choice &mdash; but because there was no other way.
          </p>
        </div>

      </div>

      {/* Bottom Footer Section */}
      <div className="flex flex-col items-center justify-center text-center z-10 px-6">
        <p className="text-xs md:text-sm text-slate-400/80 italic font-light tracking-wide mb-1.5">
          1.4 billion trips happen in India every year.
        </p>
        <p className="text-sm md:text-base text-slate-300 font-medium tracking-wide">
          Most of them, <span className="text-white font-bold">alone and unprotected.</span>
        </p>
      </div>

    </section>
  );
}
