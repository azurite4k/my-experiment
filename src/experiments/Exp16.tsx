"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2, Volume2, VolumeX } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-16", number: 16, title: "Magnetic Ferrofluid & Sub-Bass Blob", subtitle: "Metaball Polar Physics + Web Audio", concept: "A glossy liquid-chrome ferrofluid droplet that morphs and sprouts magnetic spikes toward the cursor, throbbed by procedural sub-bass.", howItWorks: "Polar radius modulated by cursor proximity and low-frequency audio amplitude.", params: ["Magnetic Pull", "Surface Tension", "Sub-Bass Pulse"] };

export default function Exp16() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [pull, setPull] = useState(0.7);
  const [tension, setTension] = useState(0.5);
  const [audioOn, setAudioOn] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);

  const pullRef = useRef(pull);
  const tensionRef = useRef(tension);
  useEffect(() => { pullRef.current = pull; }, [pull]);
  useEffect(() => { tensionRef.current = tension; }, [tension]);

  const mouseRef = useRef({ x: -1000, y: -1000, sx: -1000, sy: -1000 });
  const audioRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode; analyser: AnalyserNode } | null>(null);

  const toggleAudio = () => {
    if (audioOn) {
      if (audioRef.current) audioRef.current.gain.gain.value = 0;
      setAudioOn(false);
      return;
    }
    if (!audioRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 55;
      const gain = ctx.createGain();
      gain.gain.value = 0.12;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      osc.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);
      osc.start();
      audioRef.current = { ctx, osc, gain, analyser };
    } else {
      audioRef.current.ctx.resume();
      audioRef.current.gain.gain.value = 0.12;
    }
    setAudioOn(true);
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

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    canvas.addEventListener("pointermove", onMove);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const t = now * 0.001;
      const m = mouseRef.current;
      m.sx += (m.x - m.sx) * Math.min(1, dtS * 6);
      m.sy += (m.y - m.sy) * Math.min(1, dtS * 6);

      let amp = 0;
      if (audioOn && audioRef.current) {
        const bins = new Uint8Array(audioRef.current.analyser.frequencyBinCount);
        audioRef.current.analyser.getByteFrequencyData(bins);
        for (let i = 0; i < bins.length; i++) amp += bins[i];
        amp = amp / bins.length / 255;
        // throb frequency
        audioRef.current.osc.frequency.value = 55 + Math.sin(t * 2) * 8;
      }

      const cx = w / 2, cy = h / 2;
      const pull = pullRef.current;
      const tension = tensionRef.current;

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // blob radius modulation
      const baseR = Math.min(w, h) * 0.22;
      const points = 120;
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        let r = baseR * (1 + Math.sin(a * 3 + t) * (0.05 + (1 - tension) * 0.15));
        // cursor spike
        if (m.sx > 0) {
          const dx = Math.cos(a) * baseR;
          const dy = Math.sin(a) * baseR;
          const px = cx + dx;
          const py = cy + dy;
          const d = Math.hypot(px - m.sx, py - m.sy);
          if (d < baseR * 1.6) {
            const spike = (1 - d / (baseR * 1.6)) * pull * 60;
            r += spike;
          }
        }
        // audio throb
        r *= 1 + amp * 0.15;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 1.8);
      grad.addColorStop(0, "rgba(200,220,255,0.9)");
      grad.addColorStop(0.4, "rgba(99,102,241,0.6)");
      grad.addColorStop(0.8, "rgba(34,211,238,0.3)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // specular highlight
      const hg = ctx.createRadialGradient(cx - baseR * 0.3, cy - baseR * 0.3, 0, cx - baseR * 0.3, cy - baseR * 0.3, baseR * 0.8);
      hg.addColorStop(0, "rgba(255,255,255,0.35)");
      hg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // cursor indicator
      if (m.sx > 0) {
        ctx.beginPath();
        ctx.arc(m.sx, m.sy, 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(34,211,238,0.5)";
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [fullscreen, audioOn]);

  return (
    <section id="exp-16" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #16</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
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
              <h3 className="font-semibold mb-3 text-sm">Live Controls</h3>
              <label className="block text-xs text-white/60 mb-1">Magnetic Pull</label>
              <input type="range" min={0} max={1} step={0.01} value={pull} onChange={(e) => setPull(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Surface Tension</label>
              <input type="range" min={0} max={1} step={0.01} value={tension} onChange={(e) => setTension(+e.target.value)} className="w-full" />
              <button onClick={toggleAudio} className="mt-4 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium flex items-center justify-center gap-2">
                {audioOn ? <VolumeX size={14} /> : <Volume2 size={14} />} Sub-Bass Pulse {audioOn ? "ON" : "OFF"}
              </button>
            </GlassCard>
          </div>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #16 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
