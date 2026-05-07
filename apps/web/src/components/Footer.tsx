import { X, Globe, Code } from 'lucide-react'

const LINKS = {
  Product: ['Features', 'How it works', 'Safety', 'Download'],
  Company: ['About', 'Blog', 'Careers'],
  Legal: ['Privacy', 'Terms', 'Contact'],
}

const SOCIALS = [
  { Icon: X,    href: '#', label: 'X (Twitter)' },
  { Icon: Globe, href: '#', label: 'Instagram' },
  { Icon: Code, href: '#', label: 'GitHub' },
]

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.06] py-16 px-6">
      <div className="max-w-7xl mx-auto">

        <div className="grid grid-cols-12 gap-8 mb-16">

          {/* Brand column */}
          <div className="col-span-12 md:col-span-5">
            <a href="/" className="flex items-center gap-2.5 mb-4">
              <img src="/assets/logo/app-icon.svg" alt="Roamr" className="w-7 h-7" />
              <span className="font-syne font-bold text-white text-base tracking-tight">ROAMR</span>
            </a>
            <p className="font-dm text-[11px] text-muted tracking-[0.25em] uppercase mb-6">Travel Together.</p>
            <p className="font-dm text-sm text-muted leading-relaxed max-w-xs">
              The social travel companion. Coordinate routes, stay safe, and explore the world with your crew.
            </p>
            {/* Social icons */}
            <div className="flex items-center gap-3 mt-8">
              {SOCIALS.map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 rounded-lg border border-white/[0.08] bg-white/[0.02] flex items-center justify-center text-muted hover:text-white hover:border-white/20 transition-colors duration-200"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          <div className="col-span-12 md:col-span-7 grid grid-cols-3 gap-8">
            {Object.entries(LINKS).map(([group, items]) => (
              <div key={group}>
                <h4 className="font-dm text-[10px] font-semibold text-muted uppercase tracking-[0.25em] mb-5">{group}</h4>
                <ul className="flex flex-col gap-3">
                  {items.map((item) => (
                    <li key={item}>
                      <a href="#" className="font-dm text-sm text-muted/70 hover:text-white transition-colors duration-200">
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.05] pt-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-dm text-[10px] text-muted/60 tracking-[0.2em] uppercase">
            © 2026 Roamr. Built for travelers.
          </p>
          <p className="font-dm text-[10px] text-muted/40 tracking-[0.15em] uppercase">
            Made with love for adventurers
          </p>
        </div>

      </div>
    </footer>
  )
}
