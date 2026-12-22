"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-19", number: 19, title: "Fourier Epicycles & Lissajous Harmonic Weaver", subtitle: "Orbital Circle Math", concept: "Chains of rotating translucent glass circles trace intricate spirographs and Lissajous knots.", howItWorks: "Epicycle positions summed from rotating vectors; path traced over time.", params: ["Frequency Ratio X:Y", "Epicycle Harmonics", "Phase Shift", "Preset Patterns"] };

export default function Exp19() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [ratio, setRatio] = useState(3);
  const [harmonics, setHarmonics] = useState(5);
  const [phase, setPhase] = useState(0);
  const [preset, setPreset] = useState("Spirograph");
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const paramsRef = useRef({ ratio, harmonics, phase, preset });
  useEffect(() => { paramsRef.current = { ratio, harmonics, phase, preset }; }, [ratio, harmonics, phase, preset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const parent = canvas.parentElement;
      w = parent ? parent.clientWidth : canvas.clientWidth;
      h = parent ? parent.clientHeight : canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const path: { x: number; y: number }[] = [];
    let t = 0;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const { ratio, harmonics, phase, preset } = paramsRef.current;

      t += dtS * 0.8;
      const cx = w / 2, cy = h / 2;
      // epicycle chain
      let x = cx, y = cy;
      const R = Math.min(w, h) * 0.22;
      const pts: { x: number; y: number }[] = [{ x, y }];
      for (let i = 1; i <= harmonics; i++) {
        const r = R / (i * 1.2);
        const speed = preset === "Lissajous" ? (i % 2 === 0 ? ratio : 1) : i;
        const ang = t * speed + phase + (i * Math.PI) / harmonics;
        x += Math.cos(ang) * r;
        y += Math.sin(ang * (preset === "Lissajous" ? ratio : 1)) * r;
        pts.push({ x, y });
      }
      path.push({ x, y });
      if (path.length > 1200) path.shift();

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // path
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      if (path.length) ctx.moveTo(path[0].x, path[0].y);
      for (const p of path) ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = "rgba(34,211,238,0.7)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // epicycles
      let px = cx, py = cy;
      for (let i = 1; i <= harmonics; i++) {
        const r = R / (i * 1.2);
        const ang = t * (preset === "Lissajous" ? (i % 2 === 0 ? ratio : 1) : i) + phase + (i * Math.PI) / harmonics;
        const nx = px + Math.cos(ang) * r;
        const ny = py + Math.sin(ang * (preset === "Lissajous" ? ratio : 1)) * r;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(168,85,247,${0.35})`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.stroke();
        px = nx; py = ny;
      }
      // tip glow
      const g = ctx.createRadialGradient(px, py, 0, px, py, 8);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [fullscreen]);

  return (
    <section id="exp-19" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #19</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => {}} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Preset Patterns</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {["Spirograph", "Lissajous", "Rose"].map((p) => (
                  <button key={p} onClick={() => setPreset(p)} className={`modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium ${preset === p ? "ring-2 ring-cyan-400" : ""}`}>{p}</button>
                ))}
              </div>
              <label className="block text-xs text-white/60 mb-1">Frequency Ratio X:Y</label>
              <input type="range" min={1} max={8} step={1} value={ratio} onChange={(e) => setRatio(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Epicycle Harmonics Count</label>
              <input type="range" min={1} max={10} step={1} value={harmonics} onChange={(e) => setHarmonics(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Phase Shift</label>
              <input type="range" min={0} max={6.28} step={0.01} value={phase} onChange={(e) => setPhase(+e.target.value)} className="w-full" />
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #19 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
