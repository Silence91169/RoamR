# Roamr — Helix Hero + Firebase Upgrade

## PART 1 — Install Firebase, remove Supabase

```bash
pnpm remove @supabase/supabase-js
pnpm add firebase
```

Replace src/lib/supabase.js with src/lib/firebase.js:

```js
import { initializeApp } from 'firebase/app'
import { getFirestore, collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

export async function joinWaitlist(email) {
  const q = query(collection(db, 'waitlist'), where('email', '==', email))
  const existing = await getDocs(q)
  if (!existing.empty) throw new Error('already_registered')
  await addDoc(collection(db, 'waitlist'), {
    email,
    createdAt: serverTimestamp(),
  })
}
```

Update .env.example:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Update .env.local with placeholder values so dev doesn't crash:
```
VITE_FIREBASE_API_KEY=placeholder
VITE_FIREBASE_AUTH_DOMAIN=placeholder.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=placeholder
VITE_FIREBASE_STORAGE_BUCKET=placeholder.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:placeholder
```

Update ALL imports of joinWaitlist across components to use '../lib/firebase'

---

## PART 2 — 3D Helix Hero Animation

Replace the current Hero.jsx completely with this new version.

### Visual description
A dark hero section with a large 3D animated double helix (DNA strand style) 
as the centerpiece background element. The helix:
- Rotates slowly on Y axis
- Two intertwined spiral strands in Roamr Blue (#1DBEFC) and Trail Orange (#FF6B35)
- Connected by "rungs" (thin lines between the two strands) in white/10 opacity
- Glowing node spheres at each connection point
- Floats gently up and down using @react-three/drei Float component
- The helix is TALL — fills the full viewport height
- Positioned center-right of screen, content on left

### Layout change
Switch from centered layout to SPLIT layout:
- Left side (text content): text-left, max-w-xl
- Right side: Three.js Canvas with the helix (full height)
- On mobile: helix goes behind content, centered, reduced opacity

### Helix implementation in Three.js

```jsx
// HelixStrand component
function HelixStrand() {
  const groupRef = useRef()
  
  // Generate helix geometry
  const { strand1Points, strand2Points, rungs } = useMemo(() => {
    const strand1 = []
    const strand2 = []
    const rungs = []
    const turns = 4        // number of full rotations
    const pointsPerTurn = 30
    const total = turns * pointsPerTurn
    const height = 12      // total height
    const radius = 1.8     // helix radius
    
    for (let i = 0; i <= total; i++) {
      const t = i / total
      const angle = t * Math.PI * 2 * turns
      const y = (t - 0.5) * height
      
      const x1 = Math.cos(angle) * radius
      const z1 = Math.sin(angle) * radius
      const x2 = Math.cos(angle + Math.PI) * radius
      const z2 = Math.sin(angle + Math.PI) * radius
      
      strand1.push(new THREE.Vector3(x1, y, z1))
      strand2.push(new THREE.Vector3(x2, y, z2))
      
      // Add rungs every N points
      if (i % 6 === 0) {
        rungs.push([
          new THREE.Vector3(x1, y, z1),
          new THREE.Vector3(x2, y, z2)
        ])
      }
    }
    return { strand1Points: strand1, strand2Points: strand2, rungs }
  }, [])

  // Create tube curves
  const curve1 = useMemo(() => new THREE.CatmullRomCurve3(strand1Points), [strand1Points])
  const curve2 = useMemo(() => new THREE.CatmullRomCurve3(strand2Points), [strand2Points])

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.18
    }
  })

  return (
    <Float speed={1.2} rotationIntensity={0.1} floatIntensity={0.4}>
      <group ref={groupRef}>
        {/* Strand 1 — Roamr Blue */}
        <mesh>
          <tubeGeometry args={[curve1, 200, 0.045, 8, false]} />
          <meshStandardMaterial
            color="#1DBEFC"
            emissive="#1DBEFC"
            emissiveIntensity={0.6}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>

        {/* Strand 2 — Trail Orange */}
        <mesh>
          <tubeGeometry args={[curve2, 200, 0.045, 8, false]} />
          <meshStandardMaterial
            color="#FF6B35"
            emissive="#FF6B35"
            emissiveIntensity={0.5}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>

        {/* Rungs — connecting lines */}
        {rungs.map((rung, i) => {
          const mid = new THREE.Vector3().addVectors(rung[0], rung[1]).multiplyScalar(0.5)
          const length = rung[0].distanceTo(rung[1])
          const dir = new THREE.Vector3().subVectors(rung[1], rung[0]).normalize()
          const quaternion = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir
          )
          return (
            <mesh key={i} position={mid} quaternion={quaternion}>
              <cylinderGeometry args={[0.012, 0.012, length, 4]} />
              <meshStandardMaterial
                color="#ffffff"
                transparent
                opacity={0.15}
              />
            </mesh>
          )
        })}

        {/* Node spheres at rung endpoints */}
        {rungs.map((rung, i) => (
          <group key={`nodes-${i}`}>
            <mesh position={rung[0]}>
              <sphereGeometry args={[0.1, 12, 12]} />
              <meshStandardMaterial
                color="#1DBEFC"
                emissive="#1DBEFC"
                emissiveIntensity={1.2}
              />
            </mesh>
            <mesh position={rung[1]}>
              <sphereGeometry args={[0.1, 12, 12]} />
              <meshStandardMaterial
                color="#FF6B35"
                emissive="#FF6B35"
                emissiveIntensity={1.0}
              />
            </mesh>
          </group>
        ))}

        {/* Point lights for bloom-like glow effect */}
        <pointLight color="#1DBEFC" intensity={2} distance={6} position={[2, 3, 0]} />
        <pointLight color="#FF6B35" intensity={1.5} distance={6} position={[-2, -3, 0]} />
      </group>
    </Float>
  )
}
```

### Full Hero layout

```jsx
export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-deepNight">
      
      {/* Left: Content */}
      <div className="relative z-10 flex flex-col items-start text-left 
                      px-8 md:px-16 lg:px-24 max-w-2xl pt-28 pb-20 w-full lg:w-1/2">
        
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                        border border-roamrBlue/25 bg-roamrBlue/10 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-roamrBlue animate-pulse" />
          <span className="text-xs font-medium text-roamrBlue tracking-widest uppercase">
            Now in Early Access
          </span>
        </div>

        {/* Roamy mascot small */}
        <div className="flex items-center gap-3 mb-6">
          <img src="/assets/moods/happy-mood.svg" alt="Roamy" className="w-10 h-10" />
          <span className="text-smokeGray text-sm font-dm">Meet Roamy, your travel companion</span>
        </div>

        {/* Headline */}
        <h1 className="font-syne font-bold text-white leading-none tracking-tight mb-6"
            style={{ fontSize: 'clamp(52px, 7vw, 88px)' }}>
          TRAVEL<br/>
          <span className="text-roamrBlue">TOGETHER.</span>
        </h1>

        {/* Subheadline */}
        <p className="font-dm text-lg text-smokeGray leading-relaxed mb-10 max-w-md">
          The modern social adventurer's companion. Coordinate routes, 
          stay safe with real-time SOS, and explore the world with your crew.
        </p>

        {/* Waitlist form */}
        <form onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col sm:flex-row gap-3 w-full max-w-md mb-4
                         p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
          <input
            {...register('email', { required: true })}
            type="email"
            placeholder="Enter your email address"
            className="flex-1 h-14 bg-transparent px-6 text-white text-sm 
                       placeholder-smokeGray focus:outline-none font-dm"
          />
          <button type="submit" disabled={isSubmitting}
                  className="h-14 px-8 rounded-full bg-trailOrange text-white 
                             font-dm font-medium text-sm whitespace-nowrap
                             hover:brightness-110 active:scale-95 transition-all">
            {isSubmitting ? 'Joining…' : 'Claim Early Access'}
          </button>
        </form>

        {/* Trust */}
        <p className="text-xs text-smokeGray mb-10">
          <span className="text-pathGreen">✓</span> Free forever · No spam · Early access perks
        </p>

        {/* Mode pills */}
        <div className="flex flex-wrap gap-2.5">
          {MODE_PILLS.map(({ label, bg, border, text }) => (
            <span key={label}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium 
                              border ${bg} ${border} ${text} font-dm`}>
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Right: 3D Helix Canvas */}
      <div className="absolute right-0 top-0 w-full lg:w-1/2 h-full 
                      opacity-30 lg:opacity-100 pointer-events-none lg:pointer-events-auto">
        <Canvas
          camera={{ position: [0, 0, 8], fov: 55 }}
          gl={{ antialias: true, alpha: true }}
          dpr={[1, 2]}
        >
          <ambientLight intensity={0.3} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} />
          <HelixStrand />
        </Canvas>
      </div>

      {/* Subtle gradient fade left edge of canvas into bg */}
      <div className="absolute right-0 top-0 w-1/2 h-full pointer-events-none
                      hidden lg:block"
           style={{
             background: 'linear-gradient(to right, #0F1923 0%, transparent 25%)'
           }}
      />

    </section>
  )
}
```

### Polish details
- Add GSAP entrance animation: content items stagger in from left (x: -30 → 0)
- Helix canvas fades in with opacity animation (0 → 1, duration 1.5s, delay 0.3s)
- On scroll down, helix slowly scales down (ScrollTrigger: scale 1 → 0.85)
- Keep useForm + onSubmit logic from current Hero.jsx
- On mobile (< lg): canvas is absolute behind content at opacity-20, 
  content is centered not left-aligned

### Performance
- dpr={[1, 1.5]} on mobile
- Use React.memo on HelixStrand
- Suspend canvas with <Suspense fallback={null}>

---

## PART 3 — Verify everything works

1. Run pnpm dev
2. Confirm helix renders and rotates
3. Confirm no Firebase import errors
4. Confirm waitlist form submits without crashing (placeholder creds = expected Firebase error, that's OK)
5. Confirm all other sections still render correctly
