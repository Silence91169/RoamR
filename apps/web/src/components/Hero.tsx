import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { joinWaitlist } from '../lib/firebase'

const MODE_PILLS = [
  { label: 'Solo Mode',  bg: 'bg-accent/10',  border: 'border-accent/25',  text: 'text-accent'  },
  { label: 'Group Mode', bg: 'bg-purple/10',   border: 'border-purple/25',  text: 'text-purple'  },
  { label: 'SOS Safety', bg: 'bg-cta/10',      border: 'border-cta/25',     text: 'text-cta'     },
]

interface FormValues { email: string }

export default function Hero() {
  const [submitted, setSubmitted] = useState(false)
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<FormValues>()

  const onSubmit = async ({ email }: FormValues) => {
    try {
      await joinWaitlist(email)
    } catch {
      // placeholder creds expected in dev
    }
    setSubmitted(true)
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">

      {/* Background image layer */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=80"
          className="w-full h-full object-cover opacity-30"
          alt=""
          loading="eager"
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(15,25,35,0.5) 0%, rgba(15,25,35,0.3) 40%, rgba(15,25,35,0.7) 100%)',
          }}
        />
        {/* Ambient orbs */}
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full bg-accent/5 blur-[120px] animate-orb pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-cta/5 blur-[100px] animate-orb-reverse pointer-events-none" />
      </div>

      {/* Centered single column */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 w-full py-24 flex flex-col items-center text-center">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/25 bg-accent/10 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          <span className="font-dm text-[11px] font-medium text-accent tracking-[0.2em] uppercase">
            Now in Early Access
          </span>
        </div>

        {/* Roamy mascot */}
        <div className="relative mb-8 flex items-center justify-center">
          <span className="absolute inline-flex h-24 w-24 rounded-full bg-accent/20 animate-pulse-ring" />
          <span className="absolute inline-flex h-20 w-20 rounded-full bg-accent/10 animate-pulse-ring" style={{ animationDelay: '0.5s' }} />
          <img
            src="/assets/moods/happy-mood.svg"
            alt="Roamy"
            className="relative w-20 h-20 animate-float"
          />
        </div>

        {/* Headline */}
        <h1 className="font-syne font-bold text-white leading-none tracking-tight mb-6 text-6xl md:text-7xl lg:text-8xl">
          TRAVEL<br />
          <span className="text-accent">TOGETHER.</span>
        </h1>

        {/* Subheadline */}
        <p className="font-dm text-lg text-muted leading-relaxed mb-10 max-w-lg">
          See who's traveling your route. Move with friends in real time.
          Stay safe wherever you roam.
        </p>

        {/* Email form */}
        {submitted ? (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-green/10 border border-green/25 mb-4 w-full max-w-lg mx-auto">
            <span className="text-green text-lg">✓</span>
            <span className="font-dm text-sm text-green font-medium">You're on the list! We'll be in touch soon.</span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col sm:flex-row gap-0 w-full max-w-lg mx-auto mb-4 p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md"
          >
            <input
              {...register('email', {
                required: true,
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
              })}
              type="email"
              placeholder="Enter your email address"
              className="flex-1 h-12 bg-transparent px-6 text-white text-sm placeholder-muted focus:outline-none font-dm min-w-0"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 px-7 rounded-full bg-cta text-white font-dm font-semibold text-sm whitespace-nowrap hover:brightness-110 active:scale-95 transition-all disabled:opacity-60 flex-shrink-0"
            >
              {isSubmitting ? 'Joining…' : 'Claim Early Access'}
            </button>
          </form>
        )}

        {errors.email && (
          <p className="mb-3 font-dm text-xs text-cta">{errors.email.message}</p>
        )}

        {/* Trust */}
        <p className="font-dm text-xs text-muted mb-10">
          <span className="text-green">✓</span> Free forever · No spam · Early access perks
        </p>

        {/* Mode pills */}
        <div className="flex flex-wrap justify-center gap-2.5">
          {MODE_PILLS.map(({ label, bg, border, text }) => (
            <span
              key={label}
              className={`px-4 py-1.5 rounded-full font-dm text-xs font-medium border ${bg} ${border} ${text}`}
            >
              {label}
            </span>
          ))}
        </div>

      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none" style={{ background: 'linear-gradient(to bottom, transparent, #0F1923)' }} />
    </section>
  )
}
