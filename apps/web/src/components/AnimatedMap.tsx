export default function AnimatedMap() {
  return (
    <div className="relative w-full h-full bg-[#070E15]">

      {/* Background terrain shapes */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 900 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        {/* Terrain blobs — very low opacity */}
        <ellipse cx="150" cy="320" rx="200" ry="80" fill="#0D2818" opacity="0.5" />
        <ellipse cx="500" cy="60" rx="280" ry="60" fill="#0D2818" opacity="0.4" />
        <ellipse cx="780" cy="280" rx="180" ry="100" fill="#0D2818" opacity="0.35" />
        <path d="M 0 250 Q 100 200 220 240 Q 340 280 400 220 Q 460 160 600 180 Q 700 195 900 150 L 900 400 L 0 400 Z" fill="#091811" opacity="0.5" />

        {/* Grid — denser */}
        <defs>
          <pattern id="mapgrid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="white" strokeWidth="0.4" />
          </pattern>
          <pattern id="mapgrid-major" width="150" height="150" patternUnits="userSpaceOnUse">
            <path d="M 150 0 L 0 0 0 150" fill="none" stroke="white" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#mapgrid)" opacity="0.07" />
        <rect width="100%" height="100%" fill="url(#mapgrid-major)" opacity="0.05" />

        {/* Route glow (wide) */}
        <path
          d="M 80 310 Q 160 260 280 230 Q 380 205 460 175 Q 560 145 660 120 Q 750 100 840 108"
          fill="none"
          stroke="#1D9E75"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.12"
        />
        {/* Route glow (medium) */}
        <path
          d="M 80 310 Q 160 260 280 230 Q 380 205 460 175 Q 560 145 660 120 Q 750 100 840 108"
          fill="none"
          stroke="#1D9E75"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.2"
        />
        {/* Route line dashed */}
        <path
          d="M 80 310 Q 160 260 280 230 Q 380 205 460 175 Q 560 145 660 120 Q 750 100 840 108"
          fill="none"
          stroke="#1D9E75"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="8 5"
          opacity="0.8"
        />

        {/* ── User dot 1 — Bali (start) ── */}
        <circle cx="80" cy="310" r="14" fill="#1DBEFC" opacity="0.08" />
        <circle cx="80" cy="310" r="14" fill="none" stroke="#1DBEFC" strokeWidth="1" opacity="0.3" />
        <circle cx="80" cy="310" r="6" fill="#1DBEFC" />
        {/* Label badge */}
        <rect x="96" y="299" width="38" height="16" rx="4" fill="#0F1923" opacity="0.85" />
        <text x="115" y="311" textAnchor="middle" fill="#1DBEFC" fontSize="8" fontFamily="DM Sans, sans-serif" fontWeight="500">Bali</text>

        {/* ── User dot 2 — en route ── */}
        <circle cx="280" cy="230" r="14" fill="#1DBEFC" opacity="0.08" />
        <circle cx="280" cy="230" r="14" fill="none" stroke="#1DBEFC" strokeWidth="1" opacity="0.3" />
        <circle cx="280" cy="230" r="6" fill="#1DBEFC" />

        {/* ── User dot 3 — Ubud ── */}
        <circle cx="460" cy="175" r="14" fill="#FF6B35" opacity="0.08" />
        <circle cx="460" cy="175" r="14" fill="none" stroke="#FF6B35" strokeWidth="1" opacity="0.35" />
        <circle cx="460" cy="175" r="6" fill="#FF6B35" />
        {/* Label badge */}
        <rect x="476" y="165" width="40" height="16" rx="4" fill="#0F1923" opacity="0.85" />
        <text x="496" y="177" textAnchor="middle" fill="#FF6B35" fontSize="8" fontFamily="DM Sans, sans-serif" fontWeight="500">Ubud</text>

        {/* ── User dot 4 — ahead ── */}
        <circle cx="660" cy="120" r="14" fill="#1DBEFC" opacity="0.08" />
        <circle cx="660" cy="120" r="14" fill="none" stroke="#1DBEFC" strokeWidth="1" opacity="0.3" />
        <circle cx="660" cy="120" r="6" fill="#1DBEFC" />

        {/* ── Destination pin — Seminyak ── */}
        <circle cx="840" cy="108" r="10" fill="#1D9E75" opacity="0.2" />
        <circle cx="840" cy="108" r="5" fill="#1D9E75" />
        {/* Pin label */}
        <rect x="850" y="98" width="52" height="16" rx="4" fill="#0F1923" opacity="0.85" />
        <text x="876" y="110" textAnchor="middle" fill="#1D9E75" fontSize="8" fontFamily="DM Sans, sans-serif" fontWeight="500">Seminyak</text>

      </svg>

      {/* Vignette edges */}
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: 'inset 0 0 80px rgba(7,14,21,0.8)' }} />
    </div>
  )
}
