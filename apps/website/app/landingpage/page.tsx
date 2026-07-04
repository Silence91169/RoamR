import Hero from "./Hero";
import ModesSection from "./ModesSection";
import OfflineSection from "./OfflineSection";
import ProblemSection from "./ProblemSection";
import SafetySection from "./SafetySection";
import ItinerarySection from "./ItinerarySection";
import MemorySection from "./MemorySection";
import Footer from "./Footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Roamr - Travel Together",
  description:
    "Connect and travel together with Roamr. Explore new destinations, share itineraries, and experience seamless roaming with your companion travel app.",
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      <ModesSection />
      <OfflineSection />
      <ProblemSection />
      <SafetySection />
      <ItinerarySection />
      <MemorySection />
      <Footer />
    </>
  );
}
