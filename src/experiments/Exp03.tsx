"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Maximize2, RotateCcw, Gamepad2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import Modal from "@/components/ui/Modal";
import { EXPERIMENTS } from "@/experiments";

const META = EXPERIMENTS[2];

type Orb = { x: number; y: number; vx: number; vy: number; r: number; hue: number; trail: { x: number; y: number }[] };
type Well = { x: number; y: number; r: number; strength: number; pulse: number; rot: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number };
type Core = { x: number; y: number; vx: number; vy: number; r: number; phase: number };
type Popup = { x: number; y: number; text: string; life: number; color: string };
type Star = { x: number; y: number; z: number; phase: number };

export default function Exp03() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  const inViewRef = useRef(inView);
  useEffect(() => { inViewRef.current = inView; }, [inView]);

  const [mode, setMode] = useState<"sandbox" | "arcade">("sandbox");
  const modeRef = useRef(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [best, setBest] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setBest(+(localStorage.getItem("exp03-best") || 0)); } catch {}
  }, []);
  const scoreRef = useRef(0);
  const comboRef = useRef(1);
  const bestRef = useRef(best);
  useEffect(() => { bestRef.current = best; }, [best]);

  const [fullscreen, setFullscreen] = useState(false);
  const [inspect, setInspect] = useState(false);
  const resetRef = useRef<() => void>(() => {});

  const resetGame = () => {
    scoreRef.current = 0;
    comboRef.current = 1;
    setScore(0);
    setCombo(1);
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

    const orbs: Orb[] = [];
    const wells: Well[] = [
      { x: w * 0.3, y: h * 0.4, r: 26, strength: 1800, pulse: 0, rot: 0 },
      { x: w * 0.7, y: h * 0.55, r: 32, strength: 2400, pulse: 0, rot: 0 },
      { x: w * 0.5, y: h * 0.75, r: 20, strength: 1400, pulse: 0, rot: 0 },
    ];
    const particles: Particle[] = [];
    const cores: Core[] = [];
    const ship = { x: w / 2, y: h / 2, vx: 0, vy: 0, r: 14, angle: 0, trail: [] as { x: number; y: number }[] };
    const popups: Popup[] = [];

    const stars: Star[] = Array.from({ length: 180 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() * 1.5 + 0.3,
      phase: Math.random() * Math.PI * 2,
    }));

    const keys = new Set<string>();
    const mouse = { x: w / 2, y: h / 2, down: false, dragStart: null as { x: number; y: number } | null };

    let raf = 0;
    let last = performance.now();
    let spawnTimer = 0;
    let coreSpawnTimer = 0;

    const burst = (x: number, y: number, color: string, n = 12, size = 2.5) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 80 + Math.random() * 160;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6 + Math.random() * 0.5, color, size });
      }
    };

    const resetAll = () => {
      orbs.length = 0;
      particles.length = 0;
      cores.length = 0;
      popups.length = 0;
      ship.x = w / 2; ship.y = h / 2; ship.vx = 0; ship.vy = 0; ship.trail = [];
      resetGame();
    };
    resetRef.current = resetAll;

    const applyPreset = (name: string) => {
      orbs.length = 0;
      if (name === "Binary Dance") {
        for (let i = 0; i < 8; i++) orbs.push({ x: w * 0.3 + Math.cos(i) * 40, y: h * 0.4 + Math.sin(i) * 40, vx: 0, vy: 0, r: 6, hue: 190, trail: [] });
        for (let i = 0; i < 8; i++) orbs.push({ x: w * 0.7 + Math.cos(i) * 40, y: h * 0.6 + Math.sin(i) * 40, vx: 0, vy: 0, r: 6, hue: 285, trail: [] });
      } else if (name === "Solar System") {
        orbs.push({ x: w * 0.5, y: h * 0.5, vx: 0, vy: 0, r: 10, hue: 40, trail: [] });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          orbs.push({ x: w * 0.5 + Math.cos(a) * 120, y: h * 0.5 + Math.sin(a) * 120, vx: -Math.sin(a) * 80, vy: Math.cos(a) * 80, r: 5, hue: 190 + i * 20, trail: [] });
        }
      } else if (name === "Chaos Slingshot") {
        for (let i = 0; i < 12; i++) {
          orbs.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, r: 5 + Math.random() * 4, hue: 150 + Math.random() * 120, trail: [] });
        }
      }
    };
    (window as unknown as { __exp03_preset?: (n: string) => void }).__exp03_preset = applyPreset;

    let dashCooldown = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "Space" && modeRef.current === "arcade" && dashCooldown <= 0) {
        dashCooldown = 1.2;
        const d = Math.hypot(ship.vx, ship.vy) || 1;
        ship.x += (ship.vx / d) * 120;
        ship.y += (ship.vy / d) * 120;
        ship.vx *= 1.5;
        ship.vy *= 1.5;
        burst(ship.x, ship.y, "rgba(34,211,238,1)", 12, 2);
      }
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (document.activeElement !== canvas) return;
      keys.delete(e.code);
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      canvas.focus();
      if (modeRef.current === "sandbox") {
        mouse.down = true;
        mouse.dragStart = { x, y };
      } else {
        mouse.x = x; mouse.y = y;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (modeRef.current === "sandbox" && mouse.down && mouse.dragStart) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const dx = mouse.dragStart.x - x;
        const dy = mouse.dragStart.y - y;
        if (Math.hypot(dx, dy) > 8) {
          orbs.push({ x: mouse.dragStart.x, y: mouse.dragStart.y, vx: dx * 3, vy: dy * 3, r: 8 + Math.random() * 6, hue: 190 + Math.random() * 80, trail: [] });
        } else {
          orbs.push({ x, y, vx: 0, vy: 0, r: 8 + Math.random() * 6, hue: 190 + Math.random() * 80, trail: [] });
        }
      }
      mouse.down = false;
      mouse.dragStart = null;
    };
    const onClick = () => { canvas.focus(); };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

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

      // nebula glow
      ctx.globalCompositeOperation = "lighter";
      const neb = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      neb.addColorStop(0, "rgba(99,102,241,0.08)");
      neb.addColorStop(0.5, "rgba(168,85,247,0.05)");
      neb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      // parallax starfield
      ctx.globalCompositeOperation = "lighter";
      for (const s of stars) {
        const px = (s.x + Math.sin(t * 0.1 + s.phase) * 20 * s.z) % w;
        const py = (s.y + Math.cos(t * 0.08 + s.phase) * 10 * s.z) % h;
        const tw = 0.4 + Math.sin(t * 2 + s.phase) * 0.4;
        ctx.fillStyle = `rgba(255,255,255,${0.25 * tw * s.z})`;
        ctx.beginPath();
        ctx.arc(px < 0 ? px + w : px, py < 0 ? py + h : py, 0.8 * s.z, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // wells update
      for (const wl of wells) {
        wl.pulse += dtS * 2;
        wl.rot += dtS * 0.8;
        // gravitational field rings
        ctx.globalCompositeOperation = "lighter";
        for (let k = 1; k <= 4; k++) {
          ctx.beginPath();
          ctx.arc(wl.x, wl.y, wl.r * (2 + k * 1.2), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(168,85,247,${0.06 / k})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";

        // accretion disk
        ctx.save();
        ctx.translate(wl.x, wl.y);
        ctx.rotate(wl.rot);
        const diskGrad = ctx.createRadialGradient(0, 0, wl.r, 0, 0, wl.r * 2.2);
        diskGrad.addColorStop(0, "rgba(168,85,247,0.6)");
        diskGrad.addColorStop(0.5, "rgba(99,102,241,0.3)");
        diskGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = diskGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, wl.r * 2.2, wl.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // core
        const g = ctx.createRadialGradient(wl.x, wl.y, 0, wl.x, wl.y, wl.r * 1.6);
        g.addColorStop(0, "rgba(0,0,0,0.95)");
        g.addColorStop(0.6, "rgba(168,85,247,0.4)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(wl.x, wl.y, wl.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(wl.x, wl.y, wl.r * (1 + Math.sin(wl.pulse) * 0.12), 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(168,85,247,0.95)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      const mode = modeRef.current;

      if (mode === "sandbox") {
        spawnTimer += dtS;
        if (spawnTimer > 1.4 && orbs.length < 50) {
          spawnTimer = 0;
          orbs.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, r: 6 + Math.random() * 4, hue: 190 + Math.random() * 80, trail: [] });
        }

        for (let i = orbs.length - 1; i >= 0; i--) {
          const o = orbs[i];
          for (const wl of wells) {
            const dx = wl.x - o.x;
            const dy = wl.y - o.y;
            const d2 = dx * dx + dy * dy + 100;
            const d = Math.sqrt(d2);
            const f = (wl.strength * dtS) / d2;
            o.vx += dx * f;
            o.vy += dy * f;
            if (d < wl.r + o.r) {
              burst(o.x, o.y, `hsla(${o.hue},90%,70%,1)`, 20, 3);
              orbs.splice(i, 1);
              continue;
            }
          }
          o.vx *= 0.995;
          o.vy *= 0.995;
          o.x += o.vx * dtS;
          o.y += o.vy * dtS;
          if (o.x < 0 || o.x > w || o.y < 0 || o.y > h) {
            orbs.splice(i, 1);
            continue;
          }
          o.trail.push({ x: o.x, y: o.y });
          if (o.trail.length > 26) o.trail.shift();
        }

        // collisions
        for (let i = 0; i < orbs.length; i++) {
          for (let j = i + 1; j < orbs.length; j++) {
            const a = orbs[i], b = orbs[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < a.r + b.r) {
              burst((a.x + b.x) / 2, (a.y + b.y) / 2, "rgba(255,255,255,0.9)", 10, 2);
              const nx = (b.x - a.x) / (d || 1);
              const ny = (b.y - a.y) / (d || 1);
              const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
              a.vx -= rv * nx; a.vy -= rv * ny;
              b.vx += rv * nx; b.vy += rv * ny;
              const overlap = a.r + b.r - d;
              a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
              b.x += nx * overlap / 2; b.y += ny * overlap / 2;
            }
          }
        }

        // trails
        ctx.globalCompositeOperation = "lighter";
        for (const o of orbs) {
          if (o.trail.length < 2) continue;
          const speed = Math.hypot(o.vx, o.vy);
          const hue = (o.hue + speed * 0.4) % 360;
          ctx.beginPath();
          ctx.moveTo(o.trail[0].x, o.trail[0].y);
          for (const p of o.trail) ctx.lineTo(p.x, p.y);
          const grad = ctx.createLinearGradient(o.trail[0].x, o.trail[0].y, o.x, o.y);
          grad.addColorStop(0, `hsla(${hue}, 90%, 60%, 0)`);
          grad.addColorStop(1, `hsla(${hue}, 90%, 65%, 0.7)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        for (const o of orbs) {
          const speed = Math.hypot(o.vx, o.vy);
          const hue = (o.hue + speed * 0.4) % 360;
          const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 4);
          g.addColorStop(0, `hsla(${hue}, 90%, 70%, 0.95)`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${hue}, 90%, 75%, 1)`;
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";

        // slingshot preview
        if (mouse.down && mouse.dragStart) {
          ctx.beginPath();
          ctx.moveTo(mouse.dragStart.x, mouse.dragStart.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = "rgba(34,211,238,0.7)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        // arcade
        dashCooldown = Math.max(0, dashCooldown - dtS);
        const speed = 280;
        let ax = 0, ay = 0;
        if (keys.has("KeyW") || keys.has("ArrowUp")) ay -= 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) ay += 1;
        if (keys.has("KeyA") || keys.has("ArrowLeft")) ax -= 1;
        if (keys.has("KeyD") || keys.has("ArrowRight")) ax += 1;
        const mdx = mouse.x - ship.x;
        const mdy = mouse.y - ship.y;
        const md = Math.hypot(mdx, mdy);
        if (md > 10) { ax += mdx / md * 0.5; ay += mdy / md * 0.5; }
        const len = Math.hypot(ax, ay) || 1;
        ship.vx += (ax / len) * speed * dtS * 4;
        ship.vy += (ay / len) * speed * dtS * 4;
        ship.vx *= 0.92;
        ship.vy *= 0.92;
        ship.x += ship.vx * dtS;
        ship.y += ship.vy * dtS;
        ship.x = Math.max(ship.r, Math.min(w - ship.r, ship.x));
        ship.y = Math.max(ship.r, Math.min(h - ship.r, ship.y));
        if (Math.hypot(ship.vx, ship.vy) > 5) ship.angle = Math.atan2(ship.vy, ship.vx);
        ship.trail.push({ x: ship.x, y: ship.y });
        if (ship.trail.length > 22) ship.trail.shift();

        coreSpawnTimer += dtS;
        if (coreSpawnTimer > 0.9 && cores.length < 14) {
          coreSpawnTimer = 0;
          cores.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, r: 9, phase: Math.random() * Math.PI * 2 });
        }
        for (const c of cores) {
          c.x += c.vx * dtS;
          c.y += c.vy * dtS;
          c.phase += dtS * 3;
          if (c.x < 0 || c.x > w) c.vx *= -1;
          if (c.y < 0 || c.y > h) c.vy *= -1;
        }

        // collect cores
        for (let i = cores.length - 1; i >= 0; i--) {
          const c = cores[i];
          if (Math.hypot(c.x - ship.x, c.y - ship.y) < c.r + ship.r) {
            cores.splice(i, 1);
            comboRef.current = Math.min(comboRef.current + 0.5, 8);
            scoreRef.current += Math.round(10 * comboRef.current);
            setScore(scoreRef.current);
            setCombo(+comboRef.current.toFixed(1));
            burst(c.x, c.y, "rgba(34,211,238,1)", 16, 2.5);
            popups.push({ x: c.x, y: c.y, text: `+${Math.round(10 * comboRef.current)}`, life: 1, color: "rgba(34,211,238,1)" });
            if (comboRef.current >= 2) popups.push({ x: c.x, y: c.y - 16, text: `COMBO x${comboRef.current.toFixed(1)}`, life: 1, color: "rgba(168,85,247,1)" });
            if (scoreRef.current > bestRef.current) {
              bestRef.current = scoreRef.current;
              setBest(bestRef.current);
              try { localStorage.setItem("exp03-best", String(bestRef.current)); } catch {}
            }
          }
        }

        // singularities
        for (const wl of wells) {
          if (Math.hypot(wl.x - ship.x, wl.y - ship.y) < wl.r + ship.r) {
            comboRef.current = 1;
            setCombo(1);
            burst(ship.x, ship.y, "rgba(168,85,247,1)", 20, 3);
            popups.push({ x: ship.x, y: ship.y, text: "HIT!", life: 1, color: "rgba(168,85,247,1)" });
            ship.x = w / 2; ship.y = h / 2; ship.vx = 0; ship.vy = 0; ship.trail = [];
          }
        }

        // draw cores
        ctx.globalCompositeOperation = "lighter";
        for (const c of cores) {
          const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 4);
          g.addColorStop(0, "rgba(34,211,238,0.9)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r * 4, 0, Math.PI * 2);
          ctx.fill();
          // ring pulse
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r * (1.6 + Math.sin(c.phase * 2) * 0.4), 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(34,211,238,0.7)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(34,211,238,1)";
          ctx.fill();
        }
        // ship trail
        if (ship.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ship.trail[0].x, ship.trail[0].y);
          for (const p of ship.trail) ctx.lineTo(p.x, p.y);
          const tg = ctx.createLinearGradient(ship.trail[0].x, ship.trail[0].y, ship.x, ship.y);
          tg.addColorStop(0, "rgba(255,120,60,0)");
          tg.addColorStop(1, "rgba(255,120,60,0.8)");
          ctx.strokeStyle = tg;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        // thruster flame
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle + Math.PI);
        const flame = ctx.createRadialGradient(-ship.r * 0.5, 0, 0, -ship.r * 0.5, 0, ship.r * 1.6);
        flame.addColorStop(0, "rgba(255,180,60,0.9)");
        flame.addColorStop(1, "rgba(255,60,30,0)");
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.moveTo(-ship.r * 0.5, -ship.r * 0.4);
        ctx.lineTo(-ship.r * 1.8, 0);
        ctx.lineTo(-ship.r * 0.5, ship.r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // ship body
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.beginPath();
        ctx.moveTo(ship.r * 1.6, 0);
        ctx.lineTo(-ship.r, ship.r * 0.9);
        ctx.lineTo(-ship.r * 0.5, 0);
        ctx.lineTo(-ship.r, -ship.r * 0.9);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.fill();
        ctx.strokeStyle = "rgba(99,102,241,1)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // cockpit glow
        ctx.beginPath();
        ctx.arc(ship.r * 0.4, 0, ship.r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34,211,238,0.9)";
        ctx.fill();
        ctx.restore();
        ctx.globalCompositeOperation = "source-over";
      }

      // particles
      ctx.globalCompositeOperation = "lighter";
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dtS;
        p.y += p.vy * dtS;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.life -= dtS;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = "source-over";

      // popups
      ctx.font = "bold 14px system-ui";
      ctx.textAlign = "center";
      for (let i = popups.length - 1; i >= 0; i--) {
        const pu = popups[i];
        pu.y -= 30 * dtS;
        pu.life -= dtS;
        if (pu.life <= 0) { popups.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, pu.life);
        ctx.fillStyle = pu.color;
        ctx.fillText(pu.text, pu.x, pu.y);
        ctx.globalAlpha = 1;
      }

      // hud score in arcade on canvas? top-left already DOM
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      delete (window as unknown as { __exp03_preset?: (n: string) => void }).__exp03_preset;
    };
  }, [fullscreen]);

  return (
    <section id="exp-03" ref={sectionRef} className="py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-7xl mx-auto">
        <motion.div className="mb-8" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono text-cyan-300/80">EXP #03</span>
            <span className="text-xs text-white/40">{META.subtitle}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">{META.title}</h2>
        </motion.div>

        <GlassCard className="relative w-full overflow-hidden mb-6 relative isolate" style={{ aspectRatio: "16 / 7" }}>
          <canvas ref={canvasRef} tabIndex={0} className="absolute inset-0 w-full h-full outline-none cursor-crosshair" />
          <div className="absolute top-3 right-3 flex gap-2 z-10">
            <button onClick={() => setMode((m) => m === "sandbox" ? "arcade" : "sandbox")} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1">
              <Gamepad2 size={12} /> {mode === "sandbox" ? "Arcade Mode" : "Sandbox Mode"}
            </button>
            <button onClick={() => setFullscreen(true)} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><Maximize2 size={12} /> Expand</button>
            <button onClick={() => resetRef.current()} className="modern-pill px-3 py-1.5 text-xs flex items-center gap-1"><RotateCcw size={12} /> Reset</button>
          </div>
          {mode === "arcade" && (
            <div className="absolute top-3 left-3 z-10 flex gap-3 text-xs font-mono">
              <span className="modern-pill px-3 py-1.5">Score: {score}</span>
              <span className="modern-pill px-3 py-1.5">Combo: x{combo}</span>
              <span className="modern-pill px-3 py-1.5">Best: {best}</span>
            </div>
          )}
        </GlassCard>

        <div className="grid md:grid-cols-2 gap-6">
          <GlassCard className="p-5">
            <p className="text-white/70 text-sm leading-relaxed">{META.concept}</p>
            <motion.button layoutId={`inspect-${META.id}`} onClick={() => setInspect(true)} className="mt-4 modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
              Inspect Idea & Tech
            </motion.button>
            <div className="mt-4 text-xs text-white/50">
              Sandbox: click/drag to slingshot orbs. Arcade: WASD/Arrows or mouse, collect cores, dodge singularities.
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <h3 className="font-semibold mb-3 text-sm">Live Telemetry</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="modern-button-ghost p-3 rounded-xl">
                <div className="text-2xl font-bold">{score}</div>
                <div className="text-xs text-white/50">Score</div>
              </div>
              <div className="modern-button-ghost p-3 rounded-xl">
                <div className="text-2xl font-bold">x{combo}</div>
                <div className="text-xs text-white/50">Combo</div>
              </div>
              <div className="modern-button-ghost p-3 rounded-xl">
                <div className="text-2xl font-bold">{best}</div>
                <div className="text-xs text-white/50">Best</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {["Binary Dance", "Solar System", "Chaos Slingshot"].map((p) => (
                <button key={p} onClick={() => { const fn = (window as unknown as { __exp03_preset?: (n: string) => void }).__exp03_preset; if (fn) fn(p); }} className="modern-button-ghost px-3 py-1.5 rounded-full text-xs font-medium">{p}</button>
              ))}
            </div>
            <button onClick={() => setMode((m) => m === "sandbox" ? "arcade" : "sandbox")} className="mt-4 w-full modern-button-ghost px-4 py-2 rounded-full text-sm font-medium">
              Toggle Mini-Arcade: Void Collector
            </button>
          </GlassCard>
        </div>
      </div>

      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title="EXP #03 — Fullscreen">
        <div className="h-[70vh] relative">
          <canvas ref={canvasRef} tabIndex={0} className="absolute inset-0 w-full h-full outline-none" />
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

