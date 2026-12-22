"use client";

import { useEffect, useState } from "react";
import { LayoutGroup } from "framer-motion";
import WelcomeModal from "@/components/WelcomeModal";
import CommandPalette from "@/components/CommandPalette";
import TelemetryHUD from "@/components/TelemetryHUD";
import NavPill from "@/components/NavPill";
import FullscreenButton from "@/components/FullscreenButton";

export default function LabShell({ children }: { children: React.ReactNode }) {
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);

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
      <NavPill setWelcomeOpen={setWelcomeOpen} onCmdK={() => setCmdOpen(true)} />
      <FullscreenButton />
      <WelcomeModal open={welcomeOpen} onClose={() => setWelcomeOpen(false)} />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} setWelcomeOpen={setWelcomeOpen} />
      <TelemetryHUD />
      {children}
    </LayoutGroup>
  );
}
