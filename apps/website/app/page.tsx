import Navbar from "@/components/Navbar";
import Footer from "@/components/landing/Footer";
import Hero from "@/components/landing/Hero";
import IndiaSection from "@/components/landing/IndiaSection";
import ModesSection from "@/components/landing/ModesSection";
import PlanningSection from "@/components/landing/PlanningSection";
import ProblemSection from "@/components/landing/ProblemSection";
import SafetySection from "@/components/landing/SafetySection";
import WaitlistSection from "@/components/landing/WaitlistSection";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <ModesSection />
        <IndiaSection />
        <ProblemSection />
        <SafetySection />
        <PlanningSection />
        <WaitlistSection />
      </main>
      <Footer />
    </>
  );
}
