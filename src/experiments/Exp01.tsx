"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";
import { EXPERIMENTS } from "@/experiments";

const META = EXPERIMENTS[0];

interface Config { viscosity: number; refraction: number; colorShift: number; }

export default function Exp01() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [viscosity, setViscosity] = useState(0.5);
  const [refraction, setRefraction] = useState(0.6);
  const [colorShift, setColorShift] = useState(0.4);
  const [lensPreset, setLensPreset] = useState("Water Droplet");
  const [backdrop, setBackdrop] = useState("Neon Grid");
  const configRef = useRef<Config>({ viscosity: 0.5, refraction: 0.6, colorShift: 0.4 });
  useEffect(() => { configRef.current = { viscosity, refraction, colorShift }; }, [viscosity, refraction, colorShift]);

  const mouseRef = useRef({ x: -1000, y: -1000 });
  const ripplesRef = useRef<{ x: number; y: number; r: number; life: number }[]>([]);
  const resetRef = useRef<() => void>(() => {});
  const ripplesCountRef = useRef(0);

  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const [hud, setHud] = useState({ ripples: 0, mx: 0, my: 0 });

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

    const orbs = Array.from({ length: 8 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.02,
      vy: (Math.random() - 0.5) * 0.02,
      r: 10 + Math.random() * 16,
      hue: [190, 260, 150, 285, 210][i % 5],
    }));

    const gridSpacing = 44;

    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const reset = () => {
      ripplesRef.current = [];
      orbs.forEach((o) => { o.x = Math.random() * w; o.y = Math.random() * h; });
    };
    resetRef.current = reset;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;

      const cfg = configRef.current;
      const t = now * 0.001;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, w, h);

      for (const o of orbs) {
        o.x += Math.cos(t * 0.4 + o.x * 0.01) * 0.05 * dt + o.vx * dt;
        o.y += Math.sin(t * 0.35 + o.y * 0.01) * 0.05 * dt + o.vy * dt;
        if (o.x < 0) o.x = w;
        if (o.x > w) o.x = 0;
        if (o.y < 0) o.y = h;
        if (o.y > h) o.y = 0;
      }

      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (70 + cfg.viscosity * 50) * (dt / 1000) * 60 * 0.5;
        rp.life -= dt / 1000;
        if (rp.life <= 0) ripples.splice(i, 1);
      }

      const m = mouseRef.current;
      const refractR = 150 + cfg.refraction * 130;

      const displace = (px: number, py: number) => {
        let dx = 0, dy = 0;
        const dmx = px - m.x;
        const dmy = py - m.y;
        const dm = Math.hypot(dmx, dmy);
        if (dm < refractR && m.x > 0) {
          const f = (1 - dm / refractR) * cfg.refraction * 22;
          dx += (dmx / (dm + 0.001)) * -f;
          dy += (dmy / (dm + 0.001)) * -f;
        }
        for (const rp of ripples) {
          const drx = px - rp.x;
          const dry = py - rp.y;
          const dr = Math.hypot(drx, dry);
          const band = Math.abs(dr - rp.r);
          if (band < 22) {
            const f = (1 - band / 22) * 16 * Math.max(0, rp.life);
            const inv = dr > 0 ? 1 / dr : 0;
            dx += drx * inv * f;
            dy += dry * inv * f;
          }
        }
        dx += Math.sin(py * 0.02 + t) * 0.6;
        dy += Math.cos(px * 0.02 + t * 0.8) * 0.6;
        dx *= cfg.viscosity * 0.6 + 0.4;
        dy *= cfg.viscosity * 0.6 + 0.4;
        return { x: px + dx, y: py + dy };
      };

      // grid vertical
      for (let x = 0; x <= w; x += gridSpacing) {
        ctx.beginPath();
        for (let y = 0; y <= h; y += 6) {
          const pt = displace(x, y);
          if (y === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        // RGB dispersion: draw 3 offset lines
        for (let c = 0; c < 3; c++) {
          const off = (c - 1) * (1 + cfg.refraction * 3);
          ctx.save();
          ctx.translate(off, -off);
          ctx.strokeStyle = c === 0 ? `rgba(255,80,120,${0.18})` : c === 1 ? `rgba(80,220,255,${0.22})` : `rgba(140,120,255,${0.18})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }
      // horizontal
      for (let y = 0; y <= h; y += gridSpacing) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const pt = displace(x, y);
          if (x === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        for (let c = 0; c < 3; c++) {
          const off = (c - 1) * (1 + cfg.refraction * 3);
          ctx.save();
          ctx.translate(-off, off);
          ctx.strokeStyle = c === 0 ? `rgba(255,80,120,${0.16})` : c === 1 ? `rgba(80,220,255,${0.2})` : `rgba(140,120,255,${0.16})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }

      // grid nodes pulse
      for (let x = 0; x <= w; x += gridSpacing) {
        for (let y = 0; y <= h; y += gridSpacing) {
          const pt = displace(x, y);
          let pulse = 0.2;
          for (const rp of ripples) {
            const dr = Math.hypot(pt.x - rp.x, pt.y - rp.y);
            if (Math.abs(dr - rp.r) < 24) pulse = Math.max(pulse, Math.max(0, rp.life) * 0.9);
          }
          const dm = Math.hypot(pt.x - m.x, pt.y - m.y);
          if (dm < refractR) pulse = Math.max(pulse, (1 - dm / refractR) * 0.8);
          ctx.fillStyle = `rgba(255,255,255,${0.15 + pulse * 0.7})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.6 + pulse * 2.2, 0, Math.PI * 2);
          ctx.fill();
          if (pulse > 0.5) {
            ctx.strokeStyle = `rgba(34,211,238,${pulse * 0.6})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // orbs
      ctx.globalCompositeOperation = "lighter";
      for (const o of orbs) {
        const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 3.5);
        grad.addColorStop(0, `hsla(${o.hue}, 85%, 65%, 0.55)`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // cursor lens
      if (m.x > 0) {
        const g2 = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, refractR);
        g2.addColorStop(0, "rgba(255,255,255,0.18)");
        g2.addColorStop(0.5, "rgba(99,102,241,0.14)");
        g2.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, refractR, 0, Math.PI * 2);
        ctx.fill();
      }

      // ripples
      for (const rp of ripples) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(34,211,238,${Math.max(0, rp.life) * 0.7})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // second ring chromatic
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.92, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(168,85,247,${Math.max(0, rp.life) * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // hud update
      hudTimer += dt;
      if (hudTimer > 100) {
        hudTimer = 0;
        ripplesCountRef.current = ripples.length;
        setHud({ ripples: ripples.length, mx: Math.round(m.x), my: Math.round(m.y) });
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };
    const onLeave = () => { mouseRef.current.x = -1000; mouseRef.current.y = -1000; };
    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      ripplesRef.current.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 0, life: 1.8 });
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [fullscreen]);

  const pulse = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    ripplesRef.current.push({ x: rect.width / 2, y: rect.height / 2, r: 0, life: 2 });
  };

  return (
    <section id="exp-01" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #01</span>
            <span className="text-xs text-white/40">HTML5 Canvas + Physics</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          <div className="order-first md:order-none">
            <GlassCard className="relative h-[420px] md:h-[480px] overflow-hidden relative isolate">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" />
              {/* corner HUD */}
              <div className="absolute top-3 left-3 z-10 modern-pill px-3 py-2 text-[10px] font-mono text-white/80 space-y-0.5">
                <div>RIPPLES: {hud.ripples}</div>
                <div>CURSOR: {hud.mx}, {hud.my}</div>
              </div>
              <div className="absolute top-3 right-3 flex gap-2">
                <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1">
                  <Maximize2 size={12} /> Expand
                </button>
                <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1">
                  <RotateCcw size={12} /> Reset
                </button>
              </div>
            </GlassCard>
          </div>

          <div className="flex flex-col gap-4">
            <GlassCard className="p-5">
              <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
              <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
                Inspect Idea & Tech
              </motion.button>
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="font-semibold mb-3 text-sm">Live Controls</h3>
              <div className="flex flex-wrap gap-1 mb-3">
                {["Water Droplet", "Chromatic Prism", "Gravitational Lens"].map((p) => (
                  <button key={p} onClick={() => setLensPreset(p)} className={`px-2 py-1 rounded-full text-[10px] modern-button-ghost ${lensPreset === p ? "ring-1 ring-cyan-400" : ""}`}>{p}</button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {["Neon Grid", "Aurora Plasma", "Constellation"].map((p) => (
                  <button key={p} onClick={() => setBackdrop(p)} className={`px-2 py-1 rounded-full text-[10px] modern-button-ghost ${backdrop === p ? "ring-1 ring-cyan-400" : ""}`}>{p}</button>
                ))}
              </div>
              <label className="block text-xs text-white/60 mb-1">Viscosity</label>
              <input type="range" min={0} max={1} step={0.01} value={viscosity} onChange={(e) => setViscosity(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Refraction Strength</label>
              <input type="range" min={0} max={1} step={0.01} value={refraction} onChange={(e) => setRefraction(+e.target.value)} className="w-full" />
              <label className="block text-xs text-white/60 mb-1 mt-3">Color Shift</label>
              <input type="range" min={0} max={1} step={0.01} value={colorShift} onChange={(e) => setColorShift(+e.target.value)} className="w-full" />
              <button onClick={pulse} className="mt-4 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
                Pulse Shockwave
              </button>
            </GlassCard>
          </div>
        </div>
      </div>

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #01 — Fullscreen">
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

