"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="absolute top-0 left-0 right-0 z-50 w-full bg-transparent">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 md:py-6 lg:px-12">
        {/* Logo Section */}
        <div className="flex flex-1 items-center">
          <Link href="/landingpage" className="flex items-center gap-2.5 group">
            <Image
              src="/assets/logo.png"
              alt="Roamr Logo"
              width={36}
              height={36}
              className="h-9 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="text-2xl font-bold tracking-tight text-[#0F172A] font-sans">
              Roamr
            </span>
          </Link>
        </div>

        {/* Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-x-8 text-[17px] font-medium text-[#475569]">
          <Link href="#" className="hover:text-[#0F172A] transition-colors duration-200">
            Home
          </Link>
          <Link href="#" className="hover:text-[#0F172A] transition-colors duration-200">
            Reviews
          </Link>
          <Link href="#" className="hover:text-[#0F172A] transition-colors duration-200">
            Projects
          </Link>
          <Link href="#" className="hover:text-[#0F172A] transition-colors duration-200">
            Downloads
          </Link>
          <Link href="#" className="hover:text-[#0F172A] transition-colors duration-200">
            Contact
          </Link>
        </nav>

        {/* Action Buttons (Desktop) */}
        <div className="hidden md:flex flex-1 justify-end items-center gap-x-3.5">
          <Link
            href="#"
            className="rounded-full px-5 py-2 text-md font-semibold text-[#1E293B] border border-[#CBD5E1] hover:bg-[#F8FAFC]/80 transition-all duration-200"
          >
            Log in
          </Link>
          <Link
            href="#"
            className="rounded-full bg-[#0F172A] px-5 py-2.5 text-md font-semibold text-white shadow-sm hover:bg-[#1E293B] hover:shadow transition-all duration-200"
          >
            Sign Up
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <div className="flex md:hidden">
          <button
            type="button"
            className="-m-2.5 inline-flex items-center justify-center rounded-md p-2.5 text-slate-700"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span className="sr-only">Open main menu</span>
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              aria-hidden="true"
            >
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu (Overlay/Dropdown) */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-md shadow-lg border-b border-slate-100 absolute top-full left-0 right-0 py-4 px-6 flex flex-col gap-4 animate-in fade-in slide-in-from-top-4 duration-200">
          <nav className="flex flex-col gap-3 text-[15px] font-medium text-[#475569]">
            <Link href="#" className="hover:text-[#0F172A] transition-colors py-1.5" onClick={() => setMobileMenuOpen(false)}>
              Home
            </Link>
            <Link href="#" className="hover:text-[#0F172A] transition-colors py-1.5" onClick={() => setMobileMenuOpen(false)}>
              Reviews
            </Link>
            <Link href="#" className="hover:text-[#0F172A] transition-colors py-1.5" onClick={() => setMobileMenuOpen(false)}>
              Projects
            </Link>
            <Link href="#" className="hover:text-[#0F172A] transition-colors py-1.5" onClick={() => setMobileMenuOpen(false)}>
              Downloads
            </Link>
            <Link href="#" className="hover:text-[#0F172A] transition-colors py-1.5" onClick={() => setMobileMenuOpen(false)}>
              Contact
            </Link>
          </nav>
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
            <Link
              href="#"
              className="rounded-full text-center py-2 text-sm font-semibold text-[#1E293B] border border-[#CBD5E1] hover:bg-[#F8FAFC]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Log in
            </Link>
            <Link
              href="#"
              className="rounded-full text-center bg-[#0F172A] py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
