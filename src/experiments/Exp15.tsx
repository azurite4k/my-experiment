"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-15", number: 15, title: "Prism Overload: Neon Brick-Breaker", subtitle: "Playable Physics Mini-Arcade", concept: "Full-width Liquid Glass Arkanoid/Breakout mini-arcade with magnetic glass paddle, multi-ball split, plasma piercing ball.", howItWorks: "Ball physics with brick collisions, powerup drops, particles, screen shake.", params: ["A/D or Arrows", "Multi-Ball Split", "Plasma Piercing", "Best Score"] };

export default function Exp15() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [best, setBest] = useState(0);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setBest(+(localStorage.getItem("exp15-best") || 0)); } catch {}
  }, []);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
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

    const paddle = { x: w / 2, y: h - 40, w: 110, h: 14, targetX: w / 2 };
    type Ball = { x: number; y: number; vx: number; vy: number; r: number; pierce: boolean };
    const balls: Ball[] = [{ x: w / 2, y: h - 60, vx: 0, vy: 0, r: 7, pierce: false }];
    type Brick = { x: number; y: number; w: number; h: number; hp: number; hue: number; alive: boolean };
    const bricks: Brick[] = [];
    const cols = 10, rows = 5;
    const bw = w / cols - 6, bh = 22;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      bricks.push({ x: c * (bw + 6) + 3, y: r * (bh + 6) + 60, w: bw, h: bh, hp: r === 0 ? 2 : 1, hue: 190 + r * 25, alive: true });
    }
    type Drop = { x: number; y: number; vy: number; type: "split" | "pierce" };
    const drops: Drop[] = [];
    type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string };
    const particles: Particle[] = [];
    let shake = 0;
    let launched = false;
    const keys = new Set<string>();

    const reset = () => {
      balls.length = 0;
      balls.push({ x: w / 2, y: h - 60, vx: 0, vy: 0, r: 7, pierce: false });
      bricks.length = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: c * (bw + 6) + 3, y: r * (bh + 6) + 60, w: bw, h: bh, hp: r === 0 ? 2 : 1, hue: 190 + r * 25, alive: true });
      drops.length = 0; particles.length = 0;
      scoreRef.current = 0; livesRef.current = 3; setScore(0); setLives(3);
      launched = false; shake = 0;
    };
    resetRef.current = reset;

    const launch = () => {
      if (launched) return;
      launched = true;
      const b = balls[0];
      b.vx = (Math.random() - 0.5) * 200;
      b.vy = -320;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      keys.add(e.code);
      if (e.code === "Space") launch();
    };
    const onKeyUp = (e: KeyboardEvent) => { if (document.activeElement !== canvas) return; keys.delete(e.code); };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      paddle.targetX = e.clientX - rect.left;
    };
    const onDown = () => { canvas.focus(); launch(); };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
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

      // paddle follow
      paddle.x += (paddle.targetX - paddle.x) * Math.min(1, dtS * 12);
      if (keys.has("ArrowLeft") || keys.has("KeyA")) paddle.x -= 400 * dtS;
      if (keys.has("ArrowRight") || keys.has("KeyD")) paddle.x += 400 * dtS;
      paddle.x = Math.max(paddle.w / 2, Math.min(w - paddle.w / 2, paddle.x));

      if (!launched && balls.length) {
        balls[0].x = paddle.x;
        balls[0].y = paddle.y - 16;
      }

      // update balls
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (!launched) continue;
        b.x += b.vx * dtS;
        b.y += b.vy * dtS;
        // walls
        if (b.x < b.r) { b.x = b.r; b.vx *= -1; }
        if (b.x > w - b.r) { b.x = w - b.r; b.vx *= -1; }
        if (b.y < b.r) { b.y = b.r; b.vy *= -1; }
        // paddle
        if (b.y + b.r > paddle.y - paddle.h / 2 && b.y - b.r < paddle.y + paddle.h / 2 && b.x > paddle.x - paddle.w / 2 && b.x < paddle.x + paddle.w / 2) {
          b.vy = -Math.abs(b.vy);
          b.vx += (b.x - paddle.x) * 4;
          shake = 4;
        }
        // bricks
        for (const br of bricks) {
          if (!br.alive) continue;
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            if (!b.pierce) b.vy *= -1;
            br.hp--;
            if (br.hp <= 0) {
              br.alive = false;
              scoreRef.current += 10;
              setScore(scoreRef.current);
              if (scoreRef.current > bestRef.current) { bestRef.current = scoreRef.current; setBest(bestRef.current); try { localStorage.setItem("exp15-best", String(bestRef.current)); } catch {} }
              // particles
              for (let p = 0; p < 10; p++) particles.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, life: 0.6, color: `hsl(${br.hue},80%,60%)` });
              // drop chance
              if (Math.random() < 0.25) drops.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vy: 120, type: Math.random() < 0.5 ? "split" : "pierce" });
              shake = 6;
            }
            break;
          }
        }
        // bottom
        if (b.y > h + 20) {
          balls.splice(i, 1);
          if (balls.length === 0) {
            livesRef.current--;
            setLives(livesRef.current);
            if (livesRef.current <= 0) {
              reset();
            } else {
              balls.push({ x: paddle.x, y: h - 60, vx: 0, vy: 0, r: 7, pierce: false });
              launched = false;
            }
          }
        }
      }

      // drops
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy * dtS;
        if (d.y > paddle.y && d.x > paddle.x - paddle.w / 2 && d.x < paddle.x + paddle.w / 2) {
          if (d.type === "split") {
            const b = balls[0];
            if (b) {
              balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: b.vy, r: 7, pierce: false });
            }
          } else {
            balls.forEach((b) => (b.pierce = true));
          }
          drops.splice(i, 1);
        } else if (d.y > h) {
          drops.splice(i, 1);
        }
      }

      // particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dtS; p.y += p.vy * dtS; p.vy += 400 * dtS; p.life -= dtS;
        if (p.life <= 0) particles.splice(i, 1);
      }

      shake = Math.max(0, shake - dtS * 40);

      // render
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // bricks
      for (const br of bricks) {
        if (!br.alive) continue;
        const g = ctx.createLinearGradient(br.x, br.y, br.x, br.y + br.h);
        g.addColorStop(0, `hsla(${br.hue},80%,60%,0.9)`);
        g.addColorStop(1, `hsla(${br.hue},80%,40%,0.7)`);
        ctx.fillStyle = g;
        ctx.fillRect(br.x, br.y, br.w, br.h);
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.strokeRect(br.x, br.y, br.w, br.h);
      }
      // drops
      ctx.globalCompositeOperation = "lighter";
      for (const d of drops) {
        ctx.fillStyle = d.type === "split" ? "rgba(34,211,238,0.9)" : "rgba(244,63,94,0.9)";
        ctx.beginPath();
        ctx.arc(d.x, d.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // balls
      for (const b of balls) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 3);
        g.addColorStop(0, b.pierce ? "rgba(244,63,94,0.9)" : "rgba(255,255,255,0.95)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.pierce ? "rgba(244,63,94,1)" : "rgba(255,255,255,1)";
        ctx.fill();
      }
      // paddle
      const pg = ctx.createLinearGradient(paddle.x - paddle.w / 2, paddle.y, paddle.x + paddle.w / 2, paddle.y);
      pg.addColorStop(0, "rgba(99,102,241,0.8)");
      pg.addColorStop(0.5, "rgba(34,211,238,0.9)");
      pg.addColorStop(1, "rgba(168,85,247,0.8)");
      ctx.fillStyle = pg;
      ctx.fillRect(paddle.x - paddle.w / 2, paddle.y - paddle.h / 2, paddle.w, paddle.h);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.strokeRect(paddle.x - paddle.w / 2, paddle.y - paddle.h / 2, paddle.w, paddle.h);
      // particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [fullscreen]);

  return (
    <section id="exp-15" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #15</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <GlassCard className="relative w-full overflow-hidden mb-6" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} tabIndex={0} className="absolute inset-0 w-full h-full outline-none cursor-none" />
          <div className="absolute top-3 left-3 z-10 flex gap-3 text-xs font-mono">
            <span className="modern-pill px-3 py-1.5">Score: {score}</span>
            <span className="modern-pill px-3 py-1.5">Lives: {lives}</span>
            <span className="modern-pill px-3 py-1.5">Best: {best}</span>
          </div>
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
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
              <div>Mouse or A/D / Left-Right to move paddle</div>
              <div>Space or click to launch ball</div>
              <div>Collect drops: split balls / piercing</div>
            </div>
          </GlassCard>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #15 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
