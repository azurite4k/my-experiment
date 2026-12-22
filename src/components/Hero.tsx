"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

type Shard = { x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number; hue: number; baseX: number; baseY: number };

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000, sx: -1000, sy: -1000 });

  // Normalized pointer [-1,1] with heavy damping
  const nx = useMotionValue(0);
  const ny = useMotionValue(0);
  const sx = useSpring(nx, { stiffness: 24, damping: 28, mass: 1.6 });
  const sy = useSpring(ny, { stiffness: 24, damping: 28, mass: 1.6 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * 2 - 1;
      const y = (e.clientY - rect.top) / rect.height * 2 - 1;
      nx.set(Math.max(-1, Math.min(1, x)));
      ny.set(Math.max(-1, Math.min(1, y)));
      const m = mouseRef.current;
      m.x = e.clientX - rect.left;
      m.y = e.clientY - rect.top;
    };
    const onLeave = () => { nx.set(0); ny.set(0); mouseRef.current.x = -1000; mouseRef.current.y = -1000; };
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    return () => {
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
    };
  }, [nx, ny]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const shards: Shard[] = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? 0 : 1;
      const baseX = side === 0 ? Math.random() * w * 0.18 + 20 : w - Math.random() * w * 0.18 - 20;
      const baseY = Math.random() * h;
      shards.push({
        x: baseX, y: baseY, baseX, baseY,
        vx: 0, vy: 0,
        size: 24 + Math.random() * 40,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.005,
        hue: side === 0 ? 190 + Math.random() * 40 : 265 + Math.random() * 40,
      });
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const t = now * 0.001;

      const m = mouseRef.current;
      m.sx += (m.x - m.sx) * Math.min(1, dtS * 4.5);
      m.sy += (m.y - m.sy) * Math.min(1, dtS * 4.5);

      const px = sx.get() * 12; // clamped displacement
      const py = sy.get() * 12;

      ctx.clearRect(0, 0, w, h);

      // morphing blob lens
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.2;
      const points = 140;
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const n1 = Math.sin(a * 3 + t * 1.2) * 0.18;
        const n2 = Math.sin(a * 5 - t * 0.9) * 0.12;
        const n3 = Math.sin(a * 7 + t * 1.6) * 0.08;
        const r = baseR * (1 + n1 + n2 + n3);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 1.6);
      grad.addColorStop(0, "rgba(99,102,241,0.55)");
      grad.addColorStop(0.4, "rgba(34,211,238,0.35)");
      grad.addColorStop(0.7, "rgba(168,85,247,0.25)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // inner ring
      ctx.beginPath();
      const r2 = baseR * 0.55;
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const rr = r2 * (1 + Math.sin(a * 4 + t) * 0.06);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // shards with heavy damping + clamped parallax
      ctx.globalCompositeOperation = "lighter";
      for (const s of shards) {
        // repel from mouse
        const dx = s.x - m.sx;
        const dy = s.y - m.sy;
        const d = Math.hypot(dx, dy);
        if (d < 160 && m.sx > 0) {
          const f = (1 - d / 160) * 0.4;
          s.vx += (dx / (d + 0.1)) * f;
          s.vy += (dy / (d + 0.1)) * f;
        }
        s.vx *= 0.92;
        s.vy *= 0.92;
        s.x += s.vx * dtS * 0.5 + Math.sin(t + s.rot) * 0.06 * dtS;
        s.y += s.vy * dtS * 0.5 + Math.cos(t * 0.8 + s.rot) * 0.06 * dtS;
        s.rot += s.vr * dtS;
        if (s.x < 10) { s.x = 10; s.vx *= -0.5; }
        if (s.x > w - 10) { s.x = w - 10; s.vx *= -0.5; }
        if (s.y < 10) { s.y = 10; s.vy *= -0.5; }
        if (s.y > h - 10) { s.y = h - 10; s.vy *= -0.5; }

        const drawX = s.x + px;
        const drawY = s.y + py;
        const tilt = sx.get() * 3 * (Math.PI / 180);

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(s.rot + tilt);
        const g = ctx.createLinearGradient(-s.size / 2, -s.size / 2, s.size / 2, s.size / 2);
        g.addColorStop(0, `hsla(${s.hue}, 80%, 70%, 0.35)`);
        g.addColorStop(1, `hsla(${s.hue + 30}, 70%, 50%, 0.12)`);
        ctx.fillStyle = g;
        ctx.strokeStyle = `hsla(${s.hue}, 90%, 75%, 0.5)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -s.size / 2);
        ctx.lineTo(s.size / 3, 0);
        ctx.lineTo(0, s.size / 2);
        ctx.lineTo(-s.size / 3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalCompositeOperation = "source-over";

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [sx, sy]);

  return (
    <section id="hero" ref={containerRef} className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden scroll-mt-24 safe-top">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      <div className="absolute top-24 left-1/2 -translate-x-1/2 z-20">
        <div className="glass-pill px-5 py-2 rounded-full text-xs font-mono tracking-widest text-white/80">
          CREATIVE CODING LAB • BY AZURITE4K
        </div>
      </div>
      <div className="relative z-10 text-center px-6 max-w-4xl mt-12">
        <motion.h1
          className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.1 }}
        >
          {"MY EXPERIMENT".split("").map((ch, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 60, rotateX: -90 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.3 + i * 0.04 }}
              className="inline-block"
              style={{ transformOrigin: "bottom" }}
            >
              {ch === " " ? "\u00A0" : ch}
            </motion.span>
          ))}
        </motion.h1>
        <motion.p
          className="mt-6 text-lg sm:text-xl text-white/70 max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.9 }}
        >
          Pushing browser capabilities through AI-directed creative coding — interactive physics, generative audio, and playable web experiments
        </motion.p>
        <motion.div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24, delay: 1.05 }}
        >
          {["20 Interactive Experiments", "60FPS Web Audio & Physics", "Zero External Assets"].map((t) => (
            <div key={t} className="glass-pill px-4 py-2 rounded-full text-xs font-medium text-white/80">
              {t}
            </div>
          ))}
        </motion.div>
        <motion.div
          className="mt-10"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 1.2 }}
        >
          <button
            onClick={() => document.getElementById("experiments")?.scrollIntoView({ behavior: "smooth" })}
            className="liquid-glass px-8 py-4 rounded-full font-semibold text-white hover:scale-105 transition-transform"
          >
            Explore Experiments
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-down inline ml-2" aria-hidden="true"><path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path></svg>
          </button>
        </motion.div>
      </div>
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 text-white/50 text-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
      >
        <span>Scroll</span>
        <motion.div
          className="w-6 h-10 rounded-full border border-white/30 flex items-start justify-center p-1"
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
        >
          <motion.div className="w-1.5 h-1.5 rounded-full bg-white/70" animate={{ y: [0, 12, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }} />
        </motion.div>
      </motion.div>
    </section>
  );
}
