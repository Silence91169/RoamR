"use client";

import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative w-full h-[50vh] min-h-[450px] flex flex-col justify-between bg-[#05070F] text-white overflow-hidden">
      {/* Background Image spanning full width and height */}
      <div className="absolute inset-0 z-0 opacity-100 pointer-events-none select-none">
        <Image
          src="/assets/footerbg.jpeg"
          alt="Let's Build Footer Background"
          fill
          priority
          className="object-cover object-center lg:object-right-center w-full h-full"
          sizes="100vw"
        />
        {/* Subtle overlays to blend with page layout */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070F] via-transparent to-[#05070F]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#05070F] via-transparent to-transparent md:w-[45%]" />
      </div>

      {/* Spacing element to push content down slightly on full screen */}
      <div className="h-4 z-10" />

      {/* Main Content Area */}
      <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 lg:px-20 z-10 relative">
        <div className="max-w-[480px] md:max-w-[550px] flex flex-col items-start text-left">
          
          {/* Launching Soon Badge */}
          <span className="inline-flex items-center rounded-full bg-[#06241e] border border-[#10B981]/20 px-4 py-2 text-xs font-bold text-[#10B981] uppercase tracking-wider mb-6">
            Launching Soon
          </span>

          {/* Heading */}
          <h2 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-none mb-6">
            Let&apos;s Build
          </h2>

          {/* Description Text */}
          <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed mb-8 font-medium">
            We are launching soon on the Google Play Store and iOS App Store. Get ready to plan trips, coordinate with friends, and explore the world seamlessly.
          </p>

          {/* App Store and Google Play Buttons from internet */}
          <div className="flex flex-wrap items-center gap-4">
            <a 
              href="#" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hover:scale-[1.03] active:scale-[0.97] transition-all duration-200"
            >
              <Image
                src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg"
                alt="Download on the App Store"
                width={135}
                height={40}
                unoptimized
                className="h-10 w-auto"
              />
            </a>
            <a 
              href="#" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="hover:scale-[1.03] active:scale-[0.97] transition-all duration-200"
            >
              <Image
                src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
                alt="Get it on Google Play"
                width={135}
                height={40}
                unoptimized
                className="h-10 w-auto"
              />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Footer Links and Copyright Bar */}
      <div className="w-full border-t border-slate-800/40 bg-black/25 backdrop-blur-sm py-6 z-10 relative">
        <div className="mx-auto w-full max-w-[1440px] px-6 md:px-12 lg:px-20 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Copyright Statement */}
          <p className="text-xs text-slate-400 font-medium">
            Copyright &copy; 2026 Roamr. All rights reserved.
          </p>

          {/* Navigation Links */}
          <div className="flex items-center gap-6 text-xs text-slate-400 font-medium">
            <Link href="#" className="hover:text-white transition">Terms</Link>
            <Link href="#" className="hover:text-white transition">Privacy Policy</Link>
            <Link href="#" className="hover:text-white transition">Contact</Link>
          </div>

          {/* Social Icons (SVGs) */}
          <div className="flex items-center gap-4 text-slate-400">
            {/* Facebook icon */}
            <a href="#" className="hover:text-white transition" aria-label="Facebook">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
              </svg>
            </a>
            {/* Twitter / X icon */}
            <a href="#" className="hover:text-white transition" aria-label="X">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
          </div>

        </div>
      </div>
    </footer>
  );
}
