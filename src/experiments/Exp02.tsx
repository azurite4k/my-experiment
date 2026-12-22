"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, useInView } from "framer-motion";
import { Volume2, VolumeX, Maximize2, RotateCcw } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";
import { EXPERIMENTS } from "@/experiments";

const META = EXPERIMENTS[1];

const SCALES: Record<string, number[]> = {
  "Pentatonic Zen": [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  "Cyber Minor": [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 466.16, 523.25],
  "Lydian Dream": [261.63, 293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 659.25],
};
const NOTE_NAMES = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"];
const SHORTCUTS = ["A", "S", "D", "F", "J", "K", "L", ";"];

export default function Exp02() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [muted, setMuted] = useState(true);
  const [auto, setAuto] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [activePads, setActivePads] = useState<boolean[]>(() => Array(8).fill(false));
  const [waveform, setWaveform] = useState("Triangle");
  const [scaleName, setScaleName] = useState("Pentatonic Zen");
  const [delayAmt, setDelayAmt] = useState(0.32);
  const notes = SCALES[scaleName] || SCALES["Pentatonic Zen"];

  useEffect(() => {
    if (audioRef.current) audioRef.current.delay.delayTime.value = delayAmt;
  }, [delayAmt]);

  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    delay: DelayNode;
    feedback: GainNode;
    filter: BiquadFilterNode;
    analyser: AnalyserNode;
  } | null>(null);
  const activeNotesRef = useRef<Set<number>>(new Set());
  const autoTimerRef = useRef<number | null>(null);

  const ensureAudio = () => {
    if (audioRef.current) return audioRef.current;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.25;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    filter.Q.value = 1.2;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.32;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;

    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    filter.connect(master);
    delay.connect(master);
    master.connect(analyser);
    analyser.connect(ctx.destination);

    const a = { ctx, master, delay, feedback, filter, analyser };
    // eslint-disable-next-line react-hooks/immutability
    audioRef.current = a;
    return a;
  };

  const playNote = useCallback((freq: number, dur = 0.6, idx?: number) => {
    const a = audioRef.current;
    if (!a || muted) return;
    const ctx = a.ctx;
    const osc = ctx.createOscillator();
    const wt = waveform === "Sine" ? "sine" : waveform === "Sawtooth" ? "sawtooth" : waveform === "Warm Pad" ? "triangle" : "triangle";
    osc.type = wt as OscillatorType;
    if (waveform === "Warm Pad") {
      // add second oscillator
    }
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(a.filter);
    osc.connect(gain);
    gain.connect(a.master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.1);
    activeNotesRef.current.add(freq);
    if (idx !== undefined) {
      setActivePads((prev) => { const n = [...prev]; n[idx] = true; return n; });
      window.setTimeout(() => setActivePads((prev) => { const n = [...prev]; n[idx] = false; return n; }), dur * 1000);
    }
    window.setTimeout(() => activeNotesRef.current.delete(freq), dur * 1000);
  }, [muted, waveform]);

  const unlock = async () => {
    const a = ensureAudio();
    if (a.ctx.state === "suspended") await a.ctx.resume();
    setMuted(false);
    a.master.gain.value = 0.25;
  };

  const toggleMute = () => {
    const a = audioRef.current;
    if (!a) { unlock(); return; }
    if (muted) {
      a.ctx.resume();
      // eslint-disable-next-line react-hooks/immutability
      a.master.gain.value = 0.25;
      setMuted(false);
    } else {
      a.master.gain.value = 0;
      setMuted(true);
    }
  };

  useEffect(() => {
    if (auto && !muted) {
      let i = 0;
      autoTimerRef.current = window.setInterval(() => {
        const f = notes[i % notes.length];
        playNote(f, 0.5, i % notes.length);
        i++;
      }, 380);
    } else {
      if (autoTimerRef.current) {
        clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    }
    return () => {
      if (autoTimerRef.current) {
        clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [auto, muted, playNote, notes]);

  // keyboard play
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (muted) return;
      const idx = SHORTCUTS.indexOf(e.key.toUpperCase());
      if (idx >= 0 && !e.repeat) {
        playNote(notes[idx], 0.6, idx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [muted, playNote, notes]);

  // canvas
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

    // 400+ chladni sand particles
    const SAND = 420;
    const sand = Array.from({ length: SAND }, () => ({
      x: (Math.random() - 0.5),
      y: (Math.random() - 0.5),
      vx: 0,
      vy: 0,
    }));

    const analyser = () => audioRef.current?.analyser;
    let raf = 0;
    let last = performance.now();
    let fold = 5;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const t = now * 0.001;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2;
      const an = analyser();
      const bins = new Uint8Array(an ? an.frequencyBinCount : 64);
      if (an) an.getByteFrequencyData(bins);
      let amp = 0;
      for (let i = 0; i < bins.length; i++) amp += bins[i];
      amp = amp / bins.length / 255;

      const activeCount = activeNotesRef.current.size;
      const targetFold = activeCount >= 4 ? 8 : activeCount >= 2 ? 5 : 3;
      fold += (targetFold - fold) * 0.05;

      // frequency for chladni: use dominant bin
      let domFreq = fold;
      if (an) {
        let maxI = 0, maxV = 0;
        for (let i = 0; i < bins.length; i++) if (bins[i] > maxV) { maxV = bins[i]; maxI = i; }
        domFreq = 2 + (maxI / bins.length) * 8;
      }

      const scale = Math.min(w, h) * 0.38;

      // update sand particles toward nodal lines of chladni pattern
      for (const p of sand) {
        // chladni-like: cos(pi*n*x/L)cos(pi*m*y/L) - cos(...) ; approximate with cos
        const xn = p.x, yn = p.y;
        const val = Math.cos(Math.PI * domFreq * xn) * Math.cos(Math.PI * (domFreq * 0.7) * yn) - Math.cos(Math.PI * (domFreq * 0.7) * xn) * Math.cos(Math.PI * domFreq * yn);
        // gradient of val
        const eps = 0.01;
        const vx = (Math.cos(Math.PI * domFreq * (xn + eps)) * Math.cos(Math.PI * (domFreq * 0.7) * yn) - Math.cos(Math.PI * (domFreq * 0.7) * (xn + eps)) * Math.cos(Math.PI * domFreq * yn) - (Math.cos(Math.PI * domFreq * (xn - eps)) * Math.cos(Math.PI * (domFreq * 0.7) * yn) - Math.cos(Math.PI * (domFreq * 0.7) * (xn - eps)) * Math.cos(Math.PI * domFreq * yn))) / (2 * eps);
        const vy = (Math.cos(Math.PI * domFreq * xn) * Math.cos(Math.PI * (domFreq * 0.7) * (yn + eps)) - Math.cos(Math.PI * (domFreq * 0.7) * xn) * Math.cos(Math.PI * domFreq * (yn + eps)) - (Math.cos(Math.PI * domFreq * xn) * Math.cos(Math.PI * (domFreq * 0.7) * (yn - eps)) - Math.cos(Math.PI * (domFreq * 0.7) * xn) * Math.cos(Math.PI * domFreq * (yn - eps)))) / (2 * eps);
        const gradMag = Math.hypot(vx, vy) + 0.001;
        // move toward nodal lines (val=0): push along gradient toward zero
        const force = -val * 0.8;
        p.vx += (vx / gradMag) * force * dtS * 4;
        p.vy += (vy / gradMag) * force * dtS * 4;
        // damping + small noise
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.x += p.vx * dtS * 0.4;
        p.y += p.vy * dtS * 0.4;
        // bounds
        if (p.x > 0.95) p.x = 0.95;
        if (p.x < -0.95) p.x = -0.95;
        if (p.y > 0.95) p.y = 0.95;
        if (p.y < -0.95) p.y = -0.95;
      }

      // draw sand
      ctx.globalCompositeOperation = "lighter";
      for (const p of sand) {
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        ctx.fillStyle = `rgba(255,255,255,${0.5 + amp * 0.4})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // cymatics mandala rings
      const baseR = Math.min(w, h) * 0.28;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        const rr = baseR * (0.4 + k * 0.15);
        for (let i = 0; i <= 200; i++) {
          const a = (i / 200) * Math.PI * 2;
          const mod = Math.sin(a * fold * k + t * (1 + k * 0.3)) * (8 + amp * 20);
          const r = rr + mod;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `hsla(${190 + k * 30}, 80%, 65%, ${0.3 + amp * 0.25})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // outer spectrum ring
      ctx.beginPath();
      const specR = Math.min(w, h) * 0.42;
      const nBins = bins.length;
      for (let i = 0; i <= nBins; i++) {
        const a = (i / nBins) * Math.PI * 2 - Math.PI / 2;
        const v = bins[i % nBins] / 255;
        const r = specR + v * 40;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `rgba(34,211,238,${0.5 + amp * 0.3})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // waveform
      if (an) {
        const td = new Uint8Array(an.fftSize);
        an.getByteTimeDomainData(td);
        ctx.beginPath();
        const slice = w / td.length;
        for (let i = 0; i < td.length; i++) {
          const v = (td[i] / 128.0) - 1;
          const y = h * 0.88 + v * 30;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(168,85,247,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [fullscreen]);

  return (
    <section id="exp-02" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #02</span>
            <span className="text-xs text-white/40">{META.subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-4 order-2 md:order-1">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
                Inspect Idea & Tech
              </motion.button>
            </GlassCard>
            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Waveform</h3>
              <div className="flex flex-wrap gap-1 mb-3">
                {["Sine", "Triangle", "Sawtooth", "Warm Pad"].map((w) => (
                  <button key={w} onClick={() => setWaveform(w)} className={`px-2 py-1 rounded-full text-[10px] modern-button-ghost ${waveform === w ? "ring-1 ring-cyan-400" : ""}`}>{w}</button>
                ))}
              </div>
              <h3 className="font-semibold mb-3 text-sm">Scale</h3>
              <div className="flex flex-wrap gap-1 mb-3">
                {Object.keys(SCALES).map((s) => (
                  <button key={s} onClick={() => setScaleName(s)} className={`px-2 py-1 rounded-full text-[10px] modern-button-ghost ${scaleName === s ? "ring-1 ring-cyan-400" : ""}`}>{s}</button>
                ))}
              </div>
              <h3 className="font-semibold mb-3 text-sm">Stereo Delay / Echo</h3>
              <input type="range" min={0} max={0.8} step={0.01} value={delayAmt} onChange={(e) => setDelayAmt(+e.target.value)} className="w-full" />
              <h3 className="font-semibold mb-3 text-sm mt-3">Synth Pads</h3>
              <div className="grid grid-cols-4 gap-2">
                {notes.map((f, i) => (
                  <button
                    key={i}
                    onClick={() => { if (muted) unlock(); playNote(f, 0.7, i); }}
                    className={`modern-button-ghost aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-mono hover:scale-105 transition-transform relative overflow-hidden ${activePads[i] ? "ring-2 ring-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.6)]" : ""}`}
                  >
                    <span className="text-xs text-white/50">{NOTE_NAMES[i]}</span>
                    <span className="text-lg font-bold">{i + 1}</span>
                    <span className="text-[10px] text-white/40 mt-1">{SHORTCUTS[i]}</span>
                    {activePads[i] && (
                      <motion.span
                        className="absolute inset-0 rounded-xl"
                        initial={{ opacity: 0.6, scale: 0.8 }}
                        animate={{ opacity: 0, scale: 1.4 }}
                        transition={{ duration: 0.6 }}
                        style={{ background: "radial-gradient(circle, rgba(34,211,238,0.4), transparent)" }}
                      />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setAuto((a) => !a)} className={`flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium ${auto ? "ring-2 ring-cyan-400" : ""}`}>
                  Auto Hypnotic Arpeggio
                </button>
                <button onClick={toggleMute} className="flex-1 modern-button-ghost px-3 py-2 rounded-full text-xs font-medium flex items-center justify-center gap-1">
                  {muted ? <VolumeX size={14} /> : <Volume2 size={14} />} {muted ? "Unlock Audio" : "Mute"}
                </button>
              </div>
            </GlassCard>
          </div>

          <div className="order-1 md:order-2">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
                <button onClick={() => { activeNotesRef.current.clear(); }} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #02 — Fullscreen">
        <div className="h-[70vh] relative">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        </div>
      </Modal>

      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}>
        <div className="space-y-3 text-sm text-white/75">
          <p><strong className="text-white">Concept:</strong> {META.concept}</p>
          <p><strong className="text-white">How it works:</strong> {META.howItWorks}</p>
          <p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p>
        </div>
      </Modal>
    </section>
  );
}


