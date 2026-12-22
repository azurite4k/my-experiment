"use client";

import { useEffect, useState, type ComponentType } from "react";
import { LayoutGroup } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import AmbientBackground from "@/components/AmbientBackground";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import WelcomeModal from "@/components/WelcomeModal";
import CommandPalette from "@/components/CommandPalette";
import TelemetryHUD from "@/components/TelemetryHUD";
import NavPill from "@/components/NavPill";
import BottomNav, { type AppTab } from "@/components/BottomNav";
import FullscreenButton from "@/components/FullscreenButton";
import ExperimentGrid from "@/components/ExperimentGrid";
import { EXPERIMENT_REGISTRY } from "@/experiments/registry";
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

const EXPERIMENT_COMPONENTS: Record<string, ComponentType> = {
  "exp-01": Exp01,
  "exp-02": Exp02,
  "exp-03": Exp03,
  "exp-04": Exp04,
  "exp-05": Exp05,
  "exp-06": Exp06,
  "exp-07": Exp07,
  "exp-08": Exp08,
  "exp-09": Exp09,
  "exp-10": Exp10,
  "exp-11": Exp11,
  "exp-12": Exp12,
  "exp-13": Exp13,
  "exp-14": Exp14,
  "exp-15": Exp15,
  "exp-16": Exp16,
  "exp-17": Exp17,
  "exp-18": Exp18,
  "exp-19": Exp19,
  "exp-20": Exp20,
};

const TAB_LABELS: Record<AppTab, string> = {
  home: "Intro",
  experiments: "Experiments",
  about: "About",
};

export default function LabShell() {
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [tab, setTab] = useState<AppTab>("home");
  const [activeExperiment, setActiveExperiment] = useState<string | null>(null);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const navigate = (next: AppTab) => {
    setActiveExperiment(null);
    setTab(next);
    scrollTop();
  };

  const openExperiment = (id: string) => {
    if (id === "hero") {
      navigate("home");
      return;
    }
    if (!EXPERIMENT_COMPONENTS[id]) return;
    setTab("experiments");
    setActiveExperiment(id);
    scrollTop();
  };

  const activeMeta = EXPERIMENT_REGISTRY.find((item) => item.id === activeExperiment);
  const ActiveExperiment = activeExperiment ? EXPERIMENT_COMPONENTS[activeExperiment] : null;
  const sectionLabel = activeMeta ? activeMeta.label : TAB_LABELS[tab];
  const experimentItems = EXPERIMENT_REGISTRY.filter((item) => item.id !== "hero");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setWelcomeOpen(false);
        setCmdOpen(false);
      }
      if (e.key === "Enter" && welcomeOpen) {
        setWelcomeOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [welcomeOpen]);

  return (
    <LayoutGroup id="lab-spatial-morph">
      <AmbientBackground />
      {tab === "home" && !ActiveExperiment && (
        <NavPill
          activeId={activeExperiment}
          onSelect={openExperiment}
          setWelcomeOpen={setWelcomeOpen}
          onCmdK={() => setCmdOpen(true)}
        />
      )}
      <WelcomeModal
        open={welcomeOpen}
        onClose={() => setWelcomeOpen(false)}
        onEnter={() => navigate("experiments")}
      />
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        setWelcomeOpen={setWelcomeOpen}
        onSelectExperiment={openExperiment}
        onNavigate={navigate}
      />
      <TelemetryHUD section={sectionLabel} />

      <main className="relative min-h-screen pb-28">
        {ActiveExperiment ? (
          <div className="relative">
            <button
              onClick={() => navigate("experiments")}
              className="modern-button-ghost fixed left-4 top-4 z-50 flex items-center gap-2 px-3 py-2 text-xs sm:text-sm"
              aria-label="Back to all experiments"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">All experiments</span>
            </button>
            <ActiveExperiment />
          </div>
        ) : (
          <>
            {tab === "home" && (
              <>
                <Hero
                  onEnter={() => openExperiment("exp-01")}
                  onExplore={() => navigate("experiments")}
                />
                <ExperimentGrid
                  items={experimentItems.slice(0, 4)}
                  title="Featured experiments"
                  description="A quick start into the lab, or browse the full collection from the Experiments tab."
                  onOpen={openExperiment}
                />
              </>
            )}
            {tab === "experiments" && <ExperimentGrid onOpen={openExperiment} />}
            {tab === "about" && (
              <section className="mx-auto w-full max-w-3xl px-4 pt-24 sm:px-6">
                <div className="modern-card p-8">
                  <p className="text-xs font-mono tracking-widest text-indigo-300/80">ABOUT</p>
                  <h1 className="mt-3 text-3xl font-bold gradient-text">My Experiment</h1>
                  <p className="mt-4 leading-relaxed text-white/60">
                    An AI-directed creative coding playground by <span className="font-semibold text-white">azurite4k</span>.
                    Explore interactive physics, generative audio, emergent swarms, and playable browser experiments.
                  </p>
                  <button
                    onClick={() => setWelcomeOpen(true)}
                    className="modern-button mt-6 px-6 py-3"
                  >
                    Open welcome guide
                  </button>
                </div>
              </section>
            )}
            <Footer />
          </>
        )}
      </main>

      <BottomNav active={ActiveExperiment ? "experiments" : tab} onNavigate={navigate} />
      <FullscreenButton />
    </LayoutGroup>
  );
}
