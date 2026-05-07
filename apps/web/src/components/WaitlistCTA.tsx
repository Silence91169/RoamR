import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { joinWaitlist } from '../lib/firebase'

interface FormValues { email: string }

const AVATAR_COLORS = [
  { bg: 'bg-accent',  initial: 'A', text: 'text-bg' },
  { bg: 'bg-cta',     initial: 'B', text: 'text-white' },
  { bg: 'bg-green',   initial: 'C', text: 'text-white' },
]

export default function WaitlistCTA() {
  const [message, setMessage] = useState('')
  const { register, handleSubmit, formState: { isSubmitting, errors }, reset } = useForm<FormValues>()

  const onSubmit = async ({ email }: FormValues) => {
    try {
      const res = await joinWaitlist(email)
      setMessage(res.message)
      reset()
    } catch {
      setMessage('Something went wrong. Please try again.')
    }
  }

  return (
    <section id="waitlist" className="py-28 px-6 border-t border-white/[0.05] relative overflow-hidden">

      {/* Ambient orbs */}
      <div className="absolute -top-48 -right-48 w-[600px] h-[600px] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -left-48 w-[500px] h-[500px] rounded-full bg-cta/5 blur-[100px] pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10">
        <div
          className="flex flex-col items-center text-center p-12 md:p-20 rounded-[40px] border border-white/[0.08]"
          style={{ background: '#111B26' }}
        >
          {/* Roamy */}
          <img
            src="/assets/moods/happy-mood.svg"
            alt="Roamy"
            className="w-16 h-16 mb-6 animate-float"
          />

          {message ? (
            <div className="flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-green/10 border border-green/25 flex items-center justify-center">
                <span className="text-green text-2xl">✓</span>
              </div>
              <h2 className="font-syne font-bold text-white text-3xl">You're on the list!</h2>
              <p className="font-dm text-muted text-sm">{message}</p>
              <AvatarStack />
            </div>
          ) : (
            <>
              <h2 className="font-syne font-bold text-white tracking-tight leading-tight mb-4" style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}>
                Be the first to roam.
              </h2>
              <p className="font-dm text-base text-muted max-w-md mb-10 leading-relaxed">
                Join thousands of travelers waiting for Roamr. Early access coming soon.
              </p>

              <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col sm:flex-row gap-3 w-full max-w-md mb-6"
              >
                <input
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
                  })}
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 h-[52px] px-6 rounded-full font-dm text-sm text-white placeholder-muted focus:outline-none focus:border-accent/50 transition-colors"
                  style={{
                    background: 'rgba(15,25,35,0.6)',
                    border: `0.5px solid ${errors.email ? 'rgba(255,107,53,0.6)' : 'rgba(255,255,255,0.12)'}`,
                  }}
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-[52px] px-8 rounded-full bg-cta text-white font-dm font-semibold text-sm whitespace-nowrap hover:brightness-110 active:scale-95 transition-all duration-200 disabled:opacity-60"
                >
                  {isSubmitting ? 'Joining…' : 'Claim My Spot'}
                </button>
              </form>

              {errors.email && (
                <p className="mb-3 font-dm text-xs text-cta">{errors.email.message}</p>
              )}

              <AvatarStack />

              <p className="mt-5 font-dm text-xs text-muted">
                Free forever · No spam · Unsubscribe anytime
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function AvatarStack() {
  return (
    <div className="flex items-center gap-3 mt-2">
      <div className="flex">
        {AVATAR_COLORS.map(({ bg, initial, text }, i) => (
          <div
            key={initial}
            className={`w-8 h-8 rounded-full border-2 border-[#111B26] flex items-center justify-center font-syne font-bold text-xs ${bg} ${text}`}
            style={{ marginLeft: i > 0 ? -10 : 0, zIndex: 3 - i }}
          >
            {initial}
          </div>
        ))}
      </div>
      <span className="font-dm text-[11px] text-muted tracking-[0.15em] uppercase">
        2,400+ Travelers Waiting
      </span>
    </div>
  )
}
