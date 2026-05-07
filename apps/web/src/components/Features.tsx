import { MapPin, Users, AlertTriangle, Map } from 'lucide-react'

const FEATURES = [
  {
    icon: MapPin,
    title: 'Solo Mode',
    body: 'Discover other travelers on your route. Connect, follow, and explore together at your own pace.',
    accent: '#1DBEFC',
    topBorder: 'border-t-[#1DBEFC]',
    iconBg: 'bg-accent/10',
    iconColor: 'text-accent',
  },
  {
    icon: Users,
    title: 'Group Mode',
    body: 'Create a group, invite your crew, and track everyone live on a shared map. No one gets left behind.',
    accent: '#534AB7',
    topBorder: 'border-t-[#534AB7]',
    iconBg: 'bg-purple/10',
    iconColor: 'text-purple',
  },
  {
    icon: AlertTriangle,
    title: 'SOS Safety',
    body: 'One tap broadcasts your live location to your group and emergency contacts instantly.',
    accent: '#FF6B35',
    topBorder: 'border-t-[#FF6B35]',
    iconBg: 'bg-cta/10',
    iconColor: 'text-cta',
  },
  {
    icon: Map,
    title: 'Live Map',
    body: 'Real-time navigation built for groups. See everyone\'s position on one beautiful shared map.',
    accent: '#1D9E75',
    topBorder: 'border-t-[#1D9E75]',
    iconBg: 'bg-green/10',
    iconColor: 'text-green',
  },
]

export default function Features() {
  return (
    <section id="features" className="py-28 px-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="font-dm text-[11px] text-accent tracking-[0.3em] uppercase mb-3">Features</p>
          <h2 className="font-syne font-bold text-white tracking-tight" style={{ fontSize: 'clamp(32px, 5vw, 44px)' }}>
            Everything you need to travel smarter
          </h2>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {FEATURES.map(({ icon: Icon, title, body, topBorder, iconBg, iconColor }) => (
            <div
              key={title}
              className={`group relative bg-surface rounded-xl p-8 border-t-[3px] ${topBorder} border-x-0 border-b-0 hover:bg-white/[0.04] transition-colors duration-200 cursor-default`}
              style={{ border: '0.5px solid rgba(255,255,255,0.08)', borderTopWidth: 3 }}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg} mb-6 group-hover:scale-110 transition-transform duration-200`}>
                <Icon size={22} className={iconColor} />
              </div>
              <h3 className="font-syne font-bold text-white text-xl mb-3">{title}</h3>
              <p className="font-dm text-muted text-[15px] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
