import AmbientBackground from "@/components/AmbientBackground";
import LabShell from "@/components/LabShell";
import Hero from "@/components/Hero";
import ExperimentShowcase from "@/components/ExperimentShowcase";
import Footer from "@/components/Footer";
import Exp01 from "@/experiments/Exp01";
import Exp02 from "@/experiments/Exp02";
import Exp03 from "@/experiments/Exp03";
import Exp04 from "@/experiments/Exp04";
import Exp05 from "@/experiments/Exp05";
import Exp06 from "@/experiments/Exp06";
import Exp07 from "@/experiments/Exp07";
import Exp08 from "@/experiments/Exp08";
import Exp09 from "@/experiments/Exp09";
import Exp10 from "@/experiments/Exp10";
import Exp11 from "@/experiments/Exp11";
import Exp12 from "@/experiments/Exp12";
import Exp13 from "@/experiments/Exp13";
import Exp14 from "@/experiments/Exp14";
import Exp15 from "@/experiments/Exp15";
import Exp16 from "@/experiments/Exp16";
import Exp17 from "@/experiments/Exp17";
import Exp18 from "@/experiments/Exp18";
import Exp19 from "@/experiments/Exp19";
import Exp20 from "@/experiments/Exp20";

export default function Home() {
  return (
    <LabShell>
      <main className="relative min-h-screen">
        <AmbientBackground />
        <Hero />
        <ExperimentShowcase />
        <Exp01 />
        <Exp02 />
        <Exp03 />
        <Exp04 />
        <Exp05 />
        <Exp06 />
        <Exp07 />
        <Exp08 />
        <Exp09 />
        <Exp10 />
        <Exp11 />
        <Exp12 />
        <Exp13 />
        <Exp14 />
        <Exp15 />
        <Exp16 />
        <Exp17 />
        <Exp18 />
        <Exp19 />
        <Exp20 />
        <Footer />
      </main>
    </LabShell>
  );
}
