"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Maximize2, Volume2, VolumeX, Zap } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-07", number: 7, title: "High-Voltage Plasma & Dielectric Lightning", subtitle: "Fractal Lichtenberg Physics", concept: "Branching high-voltage cyan & violet lightning arcs strike from a central emitter toward the damped cursor and orbiting conductive nodes.", howItWorks: "Recursive midpoint displacement generates fractal arcs. Web Audio crackle optional.", params: ["Voltage Intensity", "Branch Chaos", "Trigger Arc Surge"] };

export default function Exp07() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [voltage, setVoltage] = useState(0.7);
  const [chaos, setChaos] = useState(0.6);
  const [muted, setMuted] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const mouseRef = useRef({ x: -1000, y: -1000, sx: -1000, sy: -1000 });
  const surgeRef = useRef(0);
  const audioRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null);

  const unlockAudio = () => {
    if (audioRef.current) { setMuted(false); audioRef.current.gain.gain.value = 0.04; return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 55;
    const gain = ctx.createGain();
    gain.gain.value = 0.0;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    audioRef.current = { ctx, osc, gain };
    setMuted(false);
    gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.5);
  };
  const toggleMute = () => {
    if (muted) unlockAudio();
    else { if (audioRef.current) audioRef.current.gain.gain.value = 0; setMuted(true); }
  };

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

    const nodes = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * Math.PI * 2, r: 0.35 }));
    let raf = 0;
    let last = performance.now();

    const branch = (x1: number, y1: number, x2: number, y2: number, depth: number, chaos: number) => {
      if (depth <= 0) return;
      const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * chaos * 40;
      const my = (y1 + y2) / 2 + (Math.random() - 0.5) * chaos * 40;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      branch(x1, y1, mx, my, depth - 1, chaos * 0.7);
      branch(mx, my, x2, y2, depth - 1, chaos * 0.7);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const m = mouseRef.current;
      m.sx += (m.x - m.sx) * Math.min(1, dtS * 4.5);
      m.sy += (m.y - m.sy) * Math.min(1, dtS * 4.5);

      ctx.fillStyle = "rgba(3,4,8,0.35)";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2;
      const surge = surgeRef.current;
      surgeRef.current = Math.max(0, surge - dtS * 2);

      // orbiting nodes
      ctx.globalCompositeOperation = "lighter";
      for (const n of nodes) {
        n.a += dtS * 0.6;
        const nx = cx + Math.cos(n.a) * w * n.r;
        const ny = cy + Math.sin(n.a) * h * n.r;
        // arc to node
        ctx.strokeStyle = `rgba(34,211,238,${0.5 + voltage * 0.4})`;
        ctx.lineWidth = 1.5 + voltage * 2;
        ctx.shadowColor = "rgba(34,211,238,0.8)";
        ctx.shadowBlur = 12;
        branch(cx, cy, nx, ny, 4 + Math.floor(chaos * 3), chaos * 30);
        ctx.shadowBlur = 0;
        // node glow
        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, 12);
        g.addColorStop(0, "rgba(168,85,247,0.9)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(nx, ny, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      // cursor target arc
      if (m.sx > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${0.4 + voltage * 0.4})`;
        ctx.lineWidth = 2 + voltage * 2;
        ctx.shadowColor = "rgba(255,255,255,0.9)";
        ctx.shadowBlur = 16;
        branch(cx, cy, m.sx, m.sy, 5 + Math.floor(chaos * 3), chaos * 40 * (1 + surge));
        ctx.shadowBlur = 0;
      }
      // emitter
      const eg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 + surge * 40);
      eg.addColorStop(0, "rgba(255,255,255,0.9)");
      eg.addColorStop(0.4, "rgba(34,211,238,0.6)");
      eg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + surge * 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";

      if (audioRef.current && !muted) {
        audioRef.current.osc.frequency.value = 55 + surge * 200 + Math.random() * 20;
        audioRef.current.gain.gain.value = 0.03 + voltage * 0.04 + surge * 0.06;
      }
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    canvas.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullscreen]);

  return (
    <section id="exp-07" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #07</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => { surgeRef.current = 1; }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Zap size={12} /> Surge</button>
              </div>
            </GlassCard>
          </div>
          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Live Controls</h3>
              <label className="block text-xs text-white/60 mb-1">Voltage Intensity</label>
              <input type="range" min={0} max={1} step={0.01} value={voltage} onChange={(e) => setVoltage(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Branch Chaos</label>
              <input type="range" min={0.1} max={1} step={0.01} value={chaos} onChange={(e) => setChaos(+e.target.value)} className="w-full" />
              <div className="flex gap-2 mt-4">
                <button onClick={() => { surgeRef.current = 1; }} className="flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium">Trigger Arc Surge</button>
                <button onClick={toggleMute} className="flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium flex items-center justify-center gap-1">{muted ? <VolumeX size={14} /> : <Volume2 size={14} />} {muted ? "Unlock" : "Mute"}</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #07 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
