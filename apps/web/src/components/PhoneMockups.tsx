interface PhoneProps {
  src: string
  label: string
  rotate?: number
  translateY?: number
  scale?: number
  zIndex?: number
  glowColor?: string
}

function PhoneFrame({ src, label, rotate = 0, translateY = 0, scale = 1, zIndex = 1, glowColor }: PhoneProps) {
  return (
    <div
      className="relative flex-shrink-0"
      style={{
        transform: `rotate(${rotate}deg) translateY(${translateY}px) scale(${scale})`,
        zIndex,
      }}
    >
      {/* Glow */}
      {glowColor && (
        <div
          className="absolute inset-0 rounded-[36px] blur-2xl opacity-40 pointer-events-none"
          style={{ background: glowColor, transform: 'scale(0.85) translateY(8%)' }}
        />
      )}

      {/* Phone shell */}
      <div
        className="relative rounded-[36px] overflow-hidden border border-white/10"
        style={{
          width: 210,
          height: 430,
          background: '#0A131D',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      >
        {/* Status bar */}
        <div className="absolute top-0 left-0 right-0 h-10 z-10 flex items-center justify-between px-6 pointer-events-none">
          <span className="font-dm text-[9px] text-white/50">9:41</span>
          <div className="w-20 h-5 rounded-full bg-[#0A131D] border border-white/10" />
          <span className="font-dm text-[9px] text-white/50">●●●</span>
        </div>

        {/* Screen content via iframe */}
        <div className="absolute inset-0 overflow-hidden">
          <iframe
            src={src}
            title={label}
            scrolling="no"
            style={{
              border: 'none',
              width: '250%',
              height: '250%',
              transform: 'scale(0.4)',
              transformOrigin: 'top left',
              pointerEvents: 'none',
            }}
          />
        </div>

        {/* Home indicator */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center z-10 pointer-events-none">
          <div className="w-24 h-1 rounded-full bg-white/20" />
        </div>
      </div>
    </div>
  )
}

export default function PhoneMockups() {
  return (
    <section id="screens" className="py-28 px-6 border-t border-white/[0.05] overflow-hidden">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="text-center mb-20">
          <p className="font-dm text-[11px] text-accent tracking-[0.3em] uppercase mb-3">App Screens</p>
          <h2 className="font-syne font-bold text-white tracking-tight mb-4" style={{ fontSize: 'clamp(32px, 5vw, 44px)' }}>
            Designed for every moment
          </h2>
          <p className="font-dm text-muted text-base">Available on iOS &amp; Android</p>
        </div>

        {/* Phones */}
        <div className="flex items-end justify-center gap-6">
          <PhoneFrame
            src="/screens/groups.html"
            label="Groups"
            rotate={-6}
            translateY={48}
          />
          <PhoneFrame
            src="/screens/home.html"
            label="Home"
            rotate={0}
            translateY={0}
            scale={1.08}
            zIndex={10}
            glowColor="#1DBEFC"
          />
          <PhoneFrame
            src="/screens/map.html"
            label="Map"
            rotate={6}
            translateY={48}
          />
        </div>

      </div>
    </section>
  )
}
