"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-09", number: 9, title: "Neon Cyber-Snake: Laser Grid", subtitle: "Playable Mini-Arcade", concept: "Smooth-interpolated glowing glass-ribbon Snake mini-arcade inside a wide dark cyber arena.", howItWorks: "Head moves continuously; body follows with lerp. Collect cores, dodge barriers, build combo.", params: ["WASD/Arrows", "Space Turbo", "Best Score"] };

export default function Exp09() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [best, setBest] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setBest(+(localStorage.getItem("exp09-best") || 0)); } catch {}
  }, []);
  const scoreRef = useRef(0);
  const comboRef = useRef(1);
  const bestRef = useRef(best);
  useEffect(() => { bestRef.current = best; }, [best]);

  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const resetRef = useRef<() => void>(() => {});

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

    // snake state
    const segs = 18;
    const body: { x: number; y: number }[] = [];
    for (let i = 0; i < segs; i++) body.push({ x: w * 0.3 - i * 8, y: h * 0.5 });
    let dir = { x: 1, y: 0 };
    let targetDir = { x: 1, y: 0 };
    let speed = 180;
    let food = { x: w * 0.7, y: h * 0.3 };
    const barriers: { x: number; y: number; w: number; h: number; pulse: number }[] = [
      { x: w * 0.5, y: h * 0.2, w: 120, h: 8, pulse: 0 },
      { x: w * 0.2, y: h * 0.7, w: 8, h: 100, pulse: 1 },
    ];
    let turbo = false;
    let turboCd = 0;
    let dead = false;
    let deadTimer = 0;
    const keys = new Set<string>();

    const reset = () => {
      body.length = 0;
      for (let i = 0; i < segs; i++) body.push({ x: w * 0.3 - i * 8, y: h * 0.5 });
      dir = { x: 1, y: 0 }; targetDir = { x: 1, y: 0 };
      speed = 180; turbo = false; turboCd = 0; dead = false; deadTimer = 0;
      scoreRef.current = 0; comboRef.current = 1; setScore(0); setCombo(1);
      food = { x: Math.random() * w * 0.8 + w * 0.1, y: Math.random() * h * 0.8 + h * 0.1 };
    };
    resetRef.current = reset;

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (e.code === "ArrowUp" || e.code === "KeyW") targetDir = { x: 0, y: -1 };
      if (e.code === "ArrowDown" || e.code === "KeyS") targetDir = { x: 0, y: 1 };
      if (e.code === "ArrowLeft" || e.code === "KeyA") targetDir = { x: -1, y: 0 };
      if (e.code === "ArrowRight" || e.code === "KeyD") targetDir = { x: 1, y: 0 };
      if (e.code === "Space") turbo = true;
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      if (e.code === "Space") turbo = false;
      keys.delete(e.code);
    };
    const onPointerDown = () => { canvas.focus(); };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!inViewRef.current) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;

      if (dead) {
        deadTimer -= dtS;
        if (deadTimer <= 0) reset();
      } else {
        // smooth dir
        dir.x += (targetDir.x - dir.x) * Math.min(1, dtS * 8);
        dir.y += (targetDir.y - dir.y) * Math.min(1, dtS * 8);
        const dlen = Math.hypot(dir.x, dir.y) || 1;
        dir.x /= dlen; dir.y /= dlen;

        const curSpeed = turbo && turboCd <= 0 ? speed * 2.2 : speed;
        if (turbo && turboCd <= 0) turboCd = 2;
        turboCd = Math.max(0, turboCd - dtS);

        const head = body[0];
        head.x += dir.x * curSpeed * dtS;
        head.y += dir.y * curSpeed * dtS;
        // wrap? no, die on wall
        if (head.x < 10 || head.x > w - 10 || head.y < 10 || head.y > h - 10) dead = true;

        // body follow
        for (let i = 1; i < body.length; i++) {
          const prev = body[i - 1];
          const cur = body[i];
          const dx = prev.x - cur.x;
          const dy = prev.y - cur.y;
          const d = Math.hypot(dx, dy);
          const target = 9;
          if (d > target) {
            cur.x += (dx / d) * (d - target) * Math.min(1, dtS * 12);
            cur.y += (dy / d) * (d - target) * Math.min(1, dtS * 12);
          }
        }

        // collect food
        if (Math.hypot(head.x - food.x, head.y - food.y) < 14) {
          body.push({ x: body[body.length - 1].x, y: body[body.length - 1].y });
          comboRef.current = Math.min(comboRef.current + 0.5, 10);
          scoreRef.current += Math.round(10 * comboRef.current);
          setScore(scoreRef.current);
          setCombo(+comboRef.current.toFixed(1));
          if (scoreRef.current > bestRef.current) {
            bestRef.current = scoreRef.current;
            setBest(bestRef.current);
            try { localStorage.setItem("exp09-best", String(bestRef.current)); } catch {}
          }
          food = { x: Math.random() * w * 0.8 + w * 0.1, y: Math.random() * h * 0.8 + h * 0.1 };
        }

        // barrier collision
        for (const b of barriers) {
          b.pulse += dtS * 3;
          if (head.x > b.x - b.w / 2 && head.x < b.x + b.w / 2 && head.y > b.y - b.h / 2 && head.y < b.y + b.h / 2) {
            dead = true;
          }
        }
        if (dead) { deadTimer = 1.2; comboRef.current = 1; setCombo(1); }
      }

      // render
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // grid
      ctx.strokeStyle = "rgba(99,102,241,0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      // barriers
      ctx.globalCompositeOperation = "lighter";
      for (const b of barriers) {
        const g = ctx.createLinearGradient(b.x - b.w / 2, b.y, b.x + b.w / 2, b.y);
        g.addColorStop(0, "rgba(244,63,94,0.4)");
        g.addColorStop(0.5, `rgba(244,63,94,${0.7 + Math.sin(b.pulse) * 0.2})`);
        g.addColorStop(1, "rgba(244,63,94,0.4)");
        ctx.fillStyle = g;
        ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      }

      // food
      const fg = ctx.createRadialGradient(food.x, food.y, 0, food.x, food.y, 16);
      fg.addColorStop(0, "rgba(34,211,238,0.9)");
      fg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(food.x, food.y, 16, 0, Math.PI * 2);
      ctx.fill();

      // snake body
      for (let i = body.length - 1; i >= 0; i--) {
        const p = body[i];
        const ratio = 1 - i / body.length;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
        g.addColorStop(0, `rgba(34,211,238,${0.9 * ratio + 0.1})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9 * ratio + 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // turbo indicator
      if (turboCd > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "10px monospace";
        ctx.fillText(`TURBO CD ${turboCd.toFixed(1)}`, 10, h - 10);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [fullscreen]);

  return (
    <section id="exp-09" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #09</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <GlassCard className="relative w-full overflow-hidden mb-6" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} tabIndex={0} className="absolute inset-0 w-full h-full outline-none cursor-crosshair" />
          <div className="absolute top-3 left-3 z-10 flex gap-3 text-xs font-mono">
            <span className="modern-pill px-3 py-1.5">Score: {score}</span>
            <span className="modern-pill px-3 py-1.5">Combo: x{combo}</span>
            <span className="modern-pill px-3 py-1.5">Best: {best}</span>
          </div>
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
          </div>
          {/* on-screen controls */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-2">
            {[
              { label: "↑", code: "ArrowUp" },
              { label: "←", code: "ArrowLeft" },
              { label: "↓", code: "ArrowDown" },
              { label: "→", code: "ArrowRight" },
            ].map((b) => (
              <button key={b.code} onPointerDown={() => {
                const ev = new KeyboardEvent("keydown", { code: b.code });
                window.dispatchEvent(ev);
              }} className="modern-pill w-10 h-10 rounded-full flex items-center justify-center text-sm">{b.label}</button>
            ))}
          </div>
        </GlassCard>
        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5">
            <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
            <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">Inspect Idea & Tech</motion.button>
          </GlassCard>
          <GlassCard className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Controls</h3>
            <div className="text-xs text-white/60 space-y-1">
              <div>WASD / Arrows to steer</div>
              <div>Space for Turbo Phase Boost</div>
              <div>Collect cores, dodge laser barriers</div>
            </div>
          </GlassCard>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #09 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
