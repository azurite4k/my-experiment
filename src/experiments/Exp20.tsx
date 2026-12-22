"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RotateCcw, Maximize2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";

const META = { id: "exp-20", number: 20, title: "Vector Asteroids: Zero-G Survival", subtitle: "Playable 360° Space Mini-Arcade", concept: "Pilot a thruster-powered starfighter in a wrap-around cosmic arena.", howItWorks: "Rotate/thrust, fire plasma bolts, blast asteroids, dodge mines, collect powerups.", params: ["WASD/Arrows", "Space Fire", "Wave", "Score", "High Score"] };

export default function Exp20() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "120px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [best, setBest] = useState(0);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setBest(+(localStorage.getItem("exp20-best") || 0)); } catch {}
  }, []);
  const scoreRef = useRef(0);
  const waveRef = useRef(1);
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

    const ship = { x: w / 2, y: h / 2, a: 0, vx: 0, vy: 0, r: 12, cd: 0, rapid: 0, shield: 0 };
    type Ast = { x: number; y: number; vx: number; vy: number; r: number; hp: number };
    const asteroids: Ast[] = [];
    type Bullet = { x: number; y: number; vx: number; vy: number; life: number };
    const bullets: Bullet[] = [];
    type Mine = { x: number; y: number; pulse: number };
    const mines: Mine[] = [];
    type Orb = { x: number; y: number; type: "shield" | "rapid"; phase: number };
    const orbs: Orb[] = [];
    const keys = new Set<string>();
    let gameOver = false;
    let gameOverTimer = 0;

    const spawnWave = (wave: number) => {
      asteroids.length = 0;
      const n = 3 + wave;
      for (let i = 0; i < n; i++) {
        asteroids.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, r: 28 + Math.random() * 16, hp: 2 });
      }
      mines.length = 0;
      if (wave > 1) {
        for (let i = 0; i < wave; i++) mines.push({ x: Math.random() * w, y: Math.random() * h, pulse: Math.random() * Math.PI * 2 });
      }
    };
    spawnWave(1);

    const reset = () => {
      ship.x = w / 2; ship.y = h / 2; ship.a = 0; ship.vx = 0; ship.vy = 0; ship.cd = 0; ship.rapid = 0; ship.shield = 0;
      scoreRef.current = 0; waveRef.current = 1; setScore(0); setWave(1);
      spawnWave(1);
      gameOver = false; gameOverTimer = 0;
    };
    resetRef.current = reset;

    const wrap = (v: number, max: number) => ((v % max) + max) % max;

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => { if (document.activeElement !== canvas) return; keys.delete(e.code); };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      ship.a = Math.atan2(my - ship.y, mx - ship.x);
    };
    const onDown = () => {
      canvas.focus();
      // fire
      if (ship.cd <= 0) {
        bullets.push({ x: ship.x, y: ship.y, vx: Math.cos(ship.a) * 400, vy: Math.sin(ship.a) * 400, life: 1.2 });
        ship.cd = ship.rapid > 0 ? 0.12 : 0.35;
      }
    };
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

      if (gameOver) {
        gameOverTimer -= dtS;
        if (gameOverTimer <= 0) reset();
      } else {
        // controls
        if (keys.has("ArrowLeft") || keys.has("KeyA")) ship.a -= 4 * dtS;
        if (keys.has("ArrowRight") || keys.has("KeyD")) ship.a += 4 * dtS;
        if (keys.has("ArrowUp") || keys.has("KeyW")) {
          ship.vx += Math.cos(ship.a) * 180 * dtS;
          ship.vy += Math.sin(ship.a) * 180 * dtS;
        }
        if (keys.has("Space") && ship.cd <= 0) {
          bullets.push({ x: ship.x, y: ship.y, vx: Math.cos(ship.a) * 400, vy: Math.sin(ship.a) * 400, life: 1.2 });
          ship.cd = ship.rapid > 0 ? 0.12 : 0.35;
        }
        ship.vx *= 0.99; ship.vy *= 0.99;
        ship.x = wrap(ship.x + ship.vx * dtS, w);
        ship.y = wrap(ship.y + ship.vy * dtS, h);
        ship.cd = Math.max(0, ship.cd - dtS);
        ship.rapid = Math.max(0, ship.rapid - dtS);
        ship.shield = Math.max(0, ship.shield - dtS);

        // bullets
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.x = wrap(b.x + b.vx * dtS, w);
          b.y = wrap(b.y + b.vy * dtS, h);
          b.life -= dtS;
          if (b.life <= 0) { bullets.splice(i, 1); continue; }
          // hit asteroids
          for (const a of asteroids) {
            if (Math.hypot(wrap(b.x - a.x, w), wrap(b.y - a.y, h)) < a.r) {
              a.hp--;
              bullets.splice(i, 1);
              if (a.hp <= 0) {
                // split
                if (a.r > 14) {
                  for (let k = 0; k < 2; k++) asteroids.push({ x: a.x, y: a.y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, r: a.r * 0.55, hp: 1 });
                }
                asteroids.splice(asteroids.indexOf(a), 1);
                scoreRef.current += 100;
                setScore(scoreRef.current);
                if (scoreRef.current > bestRef.current) { bestRef.current = scoreRef.current; setBest(bestRef.current); try { localStorage.setItem("exp20-best", String(bestRef.current)); } catch {} }
                // orb chance
                if (Math.random() < 0.2) orbs.push({ x: a.x, y: a.y, type: Math.random() < 0.5 ? "shield" : "rapid", phase: 0 });
              }
              break;
            }
          }
        }

        // asteroids update
        for (const a of asteroids) {
          a.x = wrap(a.x + a.vx * dtS, w);
          a.y = wrap(a.y + a.vy * dtS, h);
        }

        // mines
        for (const m of mines) m.pulse += dtS * 3;

        // orbs
        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          o.phase += dtS * 3;
          o.x = wrap(o.x + Math.sin(o.phase) * 10 * dtS, w);
          o.y = wrap(o.y + Math.cos(o.phase) * 10 * dtS, h);
          if (Math.hypot(wrap(o.x - ship.x, w), wrap(o.y - ship.y, h)) < 18) {
            if (o.type === "shield") ship.shield = 5;
            else ship.rapid = 6;
            orbs.splice(i, 1);
          }
        }

        // collisions ship-asteroid/mine
        if (ship.shield <= 0) {
          for (const a of asteroids) {
            if (Math.hypot(wrap(a.x - ship.x, w), wrap(a.y - ship.y, h)) < a.r + ship.r) {
              gameOver = true; gameOverTimer = 2;
            }
          }
          for (const m of mines) {
            if (Math.hypot(wrap(m.x - ship.x, w), wrap(m.y - ship.y, h)) < 16) {
              gameOver = true; gameOverTimer = 2;
            }
          }
        }

        // next wave
        if (asteroids.length === 0) {
          waveRef.current++;
          setWave(waveRef.current);
          spawnWave(waveRef.current);
        }
      }

      // render
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // stars
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      for (let i = 0; i < 60; i++) {
        const sx = (i * 97) % w;
        const sy = (i * 131) % h;
        ctx.fillRect(sx, sy, 1, 1);
      }

      ctx.globalCompositeOperation = "lighter";
      // asteroids
      for (const a of asteroids) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(168,85,247,0.8)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // mines
      for (const m of mines) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, 12 + Math.sin(m.pulse) * 3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(244,63,94,0.8)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // orbs
      for (const o of orbs) {
        ctx.beginPath();
        ctx.arc(o.x, o.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = o.type === "shield" ? "rgba(34,211,238,0.9)" : "rgba(250,204,21,0.9)";
        ctx.fill();
      }
      // bullets
      for (const b of bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34,211,238,1)";
        ctx.fill();
      }
      // ship
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.a);
      ctx.beginPath();
      ctx.moveTo(ship.r * 1.6, 0);
      ctx.lineTo(-ship.r, ship.r * 0.9);
      ctx.lineTo(-ship.r * 0.5, 0);
      ctx.lineTo(-ship.r, -ship.r * 0.9);
      ctx.closePath();
      ctx.fillStyle = ship.shield > 0 ? "rgba(34,211,238,0.9)" : "rgba(255,255,255,0.95)";
      ctx.fill();
      ctx.strokeStyle = "rgba(99,102,241,1)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";

      if (gameOver) {
        ctx.fillStyle = "rgba(244,63,94,0.8)";
        ctx.font = "bold 24px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("SHIP DESTROYED", w / 2, h / 2);
      }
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
    <section id="exp-20" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2"><span className="text-xs font-mono text-cyan-300/80">EXP #20</span><span className="text-xs text-white/40">{META.subtitle}</span></div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>
        <GlassCard className="relative w-full overflow-hidden mb-6" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} tabIndex={0} className="absolute inset-0 w-full h-full outline-none cursor-crosshair" />
          <div className="absolute top-3 left-3 z-10 flex gap-3 text-xs font-mono">
            <span className="modern-pill px-3 py-1.5">Score: {score}</span>
            <span className="modern-pill px-3 py-1.5">Wave: {wave}</span>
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
              <div>A/D or Left/Right to rotate</div>
              <div>W or Up to thrust</div>
              <div>Space or click to fire</div>
              <div>Collect shield/rapid orbs</div>
            </div>
          </GlassCard>
        </div>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #20 — Fullscreen"><div className="h-[70vh] relative"><canvas ref={canvasRef} className="absolute inset-0 w-full h-full" /></div></Modal>
      <Modal open={inspect} onClose={() => setInspect(false)} title="Inspect Idea & Tech" layoutId={`inspect-${META.id}`}><div className="space-y-3 text-sm text-white/75"><p><strong className="text-white">Concept:</strong> {META.concept}</p><p><strong className="text-white">How it works:</strong> {META.howItWorks}</p><p><strong className="text-white">Parameters:</strong> {META.params.join(", ")}</p></div></Modal>
    </section>
  );
}
