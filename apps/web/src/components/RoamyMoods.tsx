const MOODS = [
  {
    src: '/assets/moods/mood-normal.svg',
    label: 'Normal',
    sublabel: 'Just browsing',
    hoverBg: 'hover:bg-white/5',
    hoverBorder: 'hover:border-white/20',
    dotColor: 'bg-muted',
  },
  {
    src: '/assets/moods/happy-mood.svg',
    label: 'Happy',
    sublabel: 'On a trip',
    hoverBg: 'hover:bg-accent/5',
    hoverBorder: 'hover:border-accent/30',
    dotColor: 'bg-accent',
  },
  {
    src: '/assets/moods/mood-group.svg',
    label: 'Group',
    sublabel: 'With friends',
    hoverBg: 'hover:bg-purple/5',
    hoverBorder: 'hover:border-purple/30',
    dotColor: 'bg-purple',
  },
  {
    src: '/assets/moods/mood-sos.svg',
    label: 'SOS Alert',
    sublabel: 'Emergency',
    hoverBg: 'hover:bg-cta/5',
    hoverBorder: 'hover:border-cta/30',
    dotColor: 'bg-cta',
  },
]

export default function RoamyMoods() {
  return (
    <section id="safety" className="py-28 px-6 border-t border-white/[0.05]">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="font-dm text-[11px] text-accent tracking-[0.3em] uppercase mb-3">Your companion</p>
          <h2 className="font-syne font-bold text-white tracking-tight mb-4" style={{ fontSize: 'clamp(32px, 5vw, 44px)' }}>
            Meet Roamy — your travel companion
          </h2>
          <p className="font-dm text-muted text-base max-w-md mx-auto">
            Roamy adapts to your journey. Whether you're solo exploring or in an emergency, Roamy has your back.
          </p>
        </div>

        {/* Moods row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {MOODS.map(({ src, label, sublabel, hoverBg, hoverBorder, dotColor }) => (
            <div
              key={label}
              className={`group flex flex-col items-center gap-4 p-8 rounded-2xl border border-white/[0.06] bg-surface transition-all duration-200 cursor-default ${hoverBg} ${hoverBorder}`}
            >
              <div className="w-20 h-20 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <img
                  src={src}
                  alt={`Roamy ${label}`}
                  width={64}
                  height={64}
                  className="object-contain"
                />
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                  <span className="font-syne font-bold text-white text-sm">{label}</span>
                </div>
                <span className="font-dm text-[11px] text-muted uppercase tracking-[0.15em]">{sublabel}</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
