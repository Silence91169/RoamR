import AnimatedMap from './AnimatedMap'

export default function MapPreview() {
  return (
    <section className="py-16 px-6">
      <div
        className="relative max-w-5xl mx-auto rounded-3xl overflow-hidden border border-white/[0.08]"
        style={{
          background: 'rgba(17,27,38,0.8)',
          boxShadow: '0 0 80px rgba(29,190,252,0.08)',
          height: 420,
        }}
      >
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-5 py-3 border-b border-white/[0.06]" style={{ background: 'rgba(7,14,21,0.6)', backdropFilter: 'blur(8px)' }}>
          {/* Left: live indicator + route */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green/10 border border-green/20">
              <span className="w-1.5 h-1.5 rounded-full bg-green animate-pulse" />
              <span className="font-dm text-[10px] font-semibold text-green uppercase tracking-[0.15em]">Live</span>
            </div>
            <span className="font-dm text-sm text-white/70 tracking-wide">Bali → Ubud → Seminyak</span>
          </div>

          {/* Right: travelers badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span className="font-dm text-[11px] text-accent">3 travelers on your route</span>
          </div>
        </div>

        {/* Map fills remaining space */}
        <div className="absolute inset-0 top-[45px]">
          <AnimatedMap />
        </div>

        {/* Bottom ETA strip */}
        <div className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between px-5 py-3 border-t border-white/[0.05]" style={{ background: 'rgba(7,14,21,0.5)', backdropFilter: 'blur(8px)' }}>
          <span className="font-dm text-[11px] text-muted">Real-time group tracking · No sign-up required to view</span>
          <span className="font-dm text-[11px] font-medium text-accent">ETA 14 min</span>
        </div>

      </div>
    </section>
  )
}
