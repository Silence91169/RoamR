import Navbar from './components/Navbar'
import Hero from './components/Hero'
import MapPreview from './components/MapPreview'
import StatsBar from './components/StatsBar'
import Features from './components/Features'
import HowItWorks from './components/HowItWorks'
import PhoneMockups from './components/PhoneMockups'
import RoamyMoods from './components/RoamyMoods'
import WaitlistCTA from './components/WaitlistCTA'
import Footer from './components/Footer'

export default function App() {
  return (
    <div className="min-h-screen bg-bg font-dm text-white overflow-x-hidden">
      <Navbar />
      <Hero />
      <MapPreview />
      <StatsBar />
      <Features />
      <HowItWorks />
      <PhoneMockups />
      <RoamyMoods />
      <WaitlistCTA />
      <Footer />
    </div>
  )
}
