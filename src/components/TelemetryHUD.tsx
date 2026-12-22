"use client";

import { useEffect, useRef, useState, useCallback } from "react";


export default function TelemetryHUD() {
  const [fps, setFps] = useState(60);
  const [section, setSection] = useState("Intro");
  const [droneOn, setDroneOn] = useState(false);
  const audioRef = useRef<{ ctx: AudioContext; nodes: AudioNode[] } | null>(null);

  // FPS smoothing
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    let smoothed = 60;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 500) {
        const instant = (frames * 1000) / (now - last);
        smoothed = smoothed * 0.7 + instant * 0.3;
        setFps(Math.round(smoothed));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // active section
  useEffect(() => {
    const onScroll = () => {
      const mid = window.scrollY + window.innerHeight * 0.4;
      const ids = ["hero", "exp-01", "exp-02", "exp-03", "exp-04", "exp-05", "exp-06", "exp-07", "exp-08", "exp-09", "exp-10", "exp-11", "exp-12", "exp-13", "exp-14", "exp-15", "exp-16", "exp-17", "exp-18", "exp-19", "exp-20"];
      let best = "hero", bestDist = Infinity;
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const d = Math.abs(top - mid);
        if (d < bestDist) { bestDist = d; best = id; }
      });
      const label = best === "hero" ? "Intro" : best.toUpperCase().replace("-", " ");
      setSection(label);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const startDrone = useCallback(() => {
    if (audioRef.current) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 2);
    // C minor pad: C3 Eb3 G3
    const freqs = [130.81, 155.56, 196.0];
    const nodes: AudioNode[] = [master];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 600;
      osc.connect(filt);
      filt.connect(g);
      g.connect(master);
      osc.start();
      nodes.push(osc, g, filt);
    });
    master.connect(ctx.destination);
    audioRef.current = { ctx, nodes };
  }, []);

  const stopDrone = useCallback(() => {
    if (!audioRef.current) return;
    const { ctx, nodes } = audioRef.current;
    const master = nodes[0] as GainNode;
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    window.setTimeout(() => {
      nodes.forEach((n) => { try { (n as { stop?: () => void }).stop?.(); } catch {} });
      ctx.close();
      audioRef.current = null;
    }, 1300);
  }, []);

  const toggleDrone = useCallback(() => {
    if (droneOn) { stopDrone(); setDroneOn(false); }
    else { startDrone(); setDroneOn(true); }
  }, [droneOn, startDrone, stopDrone]);

  useEffect(() => {
    const onToggle = () => toggleDrone();
    window.addEventListener("toggle-drone", onToggle);
    return () => window.removeEventListener("toggle-drone", onToggle);
  }, [toggleDrone]);

  return (
    <div className="fixed float-top-right float-right z-40">
      <div className="glass-pill px-3 py-2 rounded-full flex items-center gap-3 text-xs font-mono text-white/80">
        <span>{fps} FPS</span>
        <span className="text-white/40">|</span>
        <span>{section}</span>
        <button
          onClick={toggleDrone}
          className={`ml-1 px-2 py-0.5 rounded-full text-[10px] ${droneOn ? "bg-cyan-500/30 text-cyan-200" : "bg-white/5 text-white/60"}`}
        >
          {droneOn ? "Drone ON" : "Drone"}
        </button>
      </div>
    </div>
  );
}
