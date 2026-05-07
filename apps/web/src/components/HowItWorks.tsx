import { UserCircle, Users, Navigation } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    icon: UserCircle,
    title: 'Create your profile',
    body: 'Sign up in 30 seconds. Set your travel style — solo explorer or group adventurer.',
  },
  {
    number: '02',
    icon: Users,
    title: 'Start or join a group',
    body: 'Create a trip group and invite your crew, or discover other travelers on your route.',
  },
  {
    number: '03',
    icon: Navigation,
    title: 'Travel together live',
    body: 'Share your live location, coordinate routes, and stay connected with one-tap SOS safety.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-28 px-6 border-t border-white/[0.05]">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="text-center mb-20">
          <p className="font-dm text-[11px] text-accent tracking-[0.3em] uppercase mb-3">How it works</p>
          <h2 className="font-syne font-bold text-white tracking-tight" style={{ fontSize: 'clamp(32px, 5vw, 44px)' }}>
            Up and running in 3 steps
          </h2>
        </div>

        {/* Steps */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">

          {/* Dashed connector — desktop only */}
          <div
            className="hidden md:block absolute top-10 left-[25%] right-[25%] h-px pointer-events-none"
            style={{
              backgroundImage: 'repeating-linear-gradient(to right, rgba(29,190,252,0.3) 0, rgba(29,190,252,0.3) 6px, transparent 6px, transparent 14px)',
            }}
          />

          {STEPS.map(({ number, icon: Icon, title, body }, i) => (
            <div key={number} className="relative flex flex-col items-center text-center group">

              {/* Number badge */}
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border border-accent/20 bg-accent/5 flex items-center justify-center group-hover:border-accent/50 group-hover:bg-accent/10 transition-all duration-300">
                  <Icon size={28} className="text-accent" />
                </div>
                <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-accent flex items-center justify-center font-syne font-bold text-[10px] text-[#0F1923]">
                  {i + 1}
                </span>
              </div>

              <h3 className="font-syne font-bold text-white text-lg mb-3">{title}</h3>
              <p className="font-dm text-muted text-sm leading-relaxed max-w-[220px]">{body}</p>
            </div>
          ))}

        </div>
      </div>
    </section>
  )
}
