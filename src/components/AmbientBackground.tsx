"use client";

import { useEffect, useRef } from "react";

export default function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const ribbons = [
      { hue: 190, speed: 0.35, amp: 90, y: 0.35, phase: 0 },
      { hue: 265, speed: 0.28, amp: 110, y: 0.5, phase: 1.2 },
      { hue: 150, speed: 0.42, amp: 80, y: 0.65, phase: 2.4 },
      { hue: 220, speed: 0.3, amp: 100, y: 0.45, phase: 3.6 },
    ];

    const bokeh = Array.from({ length: 60 }, () => ({
      x: Math.random() * 1,
      y: Math.random() * 1,
      s: Math.random() * 1.6 + 0.4,
      v: Math.random() * 0.015 + 0.005,
      phase: Math.random() * Math.PI * 2,
      hue: [190, 265, 150, 220][Math.floor(Math.random() * 4)],
    }));

    let scrollY = 0;
    const onScroll = () => { scrollY = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    let last = performance.now();
    let visible = true;
    const onVis = () => { visible = document.visibilityState === "visible"; };
    document.addEventListener("visibilitychange", onVis);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      let dt = now - last;
      last = now;
      if (dt > 50) dt = 50;
      const dtS = dt / 1000;
      const t = now * 0.001;
      const scrollNorm = Math.min(1, scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight));

      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, w, h);

      // Layer 1: flowing aurora silk ribbons
      ctx.globalCompositeOperation = "screen";
      for (const r of ribbons) {
        r.phase += dtS * r.speed;
        const hueShift = scrollNorm * 40;
        ctx.beginPath();
        const baseY = h * r.y;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= w; x += 6) {
          const y = baseY + Math.sin(x * 0.0025 + r.phase + scrollNorm * 2) * r.amp + Math.cos(x * 0.006 + r.phase * 0.7) * (r.amp * 0.4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, baseY - r.amp, 0, baseY + r.amp);
        grad.addColorStop(0, `hsla(${r.hue + hueShift}, 80%, 55%, 0)`);
        grad.addColorStop(0.5, `hsla(${r.hue + hueShift}, 80%, 55%, 0.28)`);
        grad.addColorStop(1, `hsla(${r.hue + hueShift}, 80%, 55%, 0)`);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // Layer 2: perspective wave grid
      ctx.save();
      ctx.strokeStyle = "rgba(99,102,241,0.07)";
      ctx.lineWidth = 1;
      const spacing = 52;
      for (let y = 0; y < h; y += spacing) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const yy = y + Math.sin(x * 0.004 + t * 0.6 + y * 0.01) * 6;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      for (let x = 0; x < w; x += spacing) {
        ctx.beginPath();
        for (let y = 0; y <= h; y += 8) {
          const xx = x + Math.sin(y * 0.004 + t * 0.5 + x * 0.01) * 6;
          if (y === 0) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // bokeh particles rising
      ctx.globalCompositeOperation = "lighter";
      for (const b of bokeh) {
        b.y -= b.v * dtS * 60 * 0.02;
        b.x += Math.sin(t + b.phase) * 0.0003;
        if (b.y < 0) { b.y = 1; b.x = Math.random(); }
        const px = b.x * w;
        const py = b.y * h;
        const tw = 0.5 + Math.sin(t * 2 + b.phase) * 0.4;
        const g = ctx.createRadialGradient(px, py, 0, px, py, b.s * 4);
        g.addColorStop(0, `hsla(${b.hue + scrollNorm * 30}, 80%, 70%, ${0.45 * tw})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, b.s * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      // subtle vignette
      const vg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.5)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 -z-10 pointer-events-none" aria-hidden />;
}
