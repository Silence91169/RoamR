const STATS = [
  { value: '2,400+', label: 'Early signups' },
  { value: '9',      label: 'App screens designed' },
  { value: '2',      label: 'Travel modes' },
  { value: '1-tap',  label: 'SOS activation' },
]

export default function StatsBar() {
  return (
    <div className="border-y border-white/[0.06] bg-surface/40">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/[0.06]">
          {STATS.map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center justify-center py-8 px-4 text-center">
              <span className="font-syne font-bold text-2xl text-white mb-1">{value}</span>
              <span className="font-dm text-xs text-muted uppercase tracking-[0.15em]">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
