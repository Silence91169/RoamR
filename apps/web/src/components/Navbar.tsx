import { useState, useEffect } from 'react'
import { Menu, X } from 'lucide-react'

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Safety', href: '#safety' },
  { label: 'Screens', href: '#screens' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0F1923]/90 backdrop-blur-xl border-b border-white/[0.06]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between" style={{ height: 72 }}>

        {/* Logo */}
        <a href="/" className="flex items-center gap-2.5 group">
          <img src="/assets/logo/app-icon.svg" alt="Roamr" className="w-8 h-8" />
          <span className="font-syne font-bold text-white text-lg tracking-tight">ROAMR</span>
        </a>

        {/* Center nav — desktop */}
        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="font-dm text-[11px] font-medium text-muted uppercase tracking-[0.18em] hover:text-white transition-colors duration-200"
            >
              {label}
            </a>
          ))}
        </div>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <a
            href="#waitlist"
            className="hidden sm:flex h-10 items-center px-5 rounded-full bg-cta text-white font-dm font-semibold text-sm whitespace-nowrap hover:brightness-110 active:scale-95 transition-all duration-200"
          >
            Join Waitlist
          </a>
          <button
            className="md:hidden w-9 h-9 flex items-center justify-center text-muted hover:text-white transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/[0.06] bg-[#0F1923]/95 backdrop-blur-xl px-6 py-4 flex flex-col gap-4">
          {NAV_LINKS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="font-dm text-sm text-muted uppercase tracking-[0.18em] hover:text-white transition-colors"
            >
              {label}
            </a>
          ))}
          <a
            href="#waitlist"
            onClick={() => setMenuOpen(false)}
            className="mt-2 flex h-11 items-center justify-center px-5 rounded-full bg-cta text-white font-dm font-semibold text-sm"
          >
            Join Waitlist
          </a>
        </div>
      )}
    </nav>
  )
}
