"use client";

import { ArrowRight } from "lucide-react";
import { EXPERIMENT_REGISTRY, type ExperimentRegistryItem } from "@/experiments/registry";

interface ExperimentGridProps {
  items?: ExperimentRegistryItem[];
  onOpen: (id: string) => void;
  title?: string;
  description?: string;
}

export default function ExperimentGrid({
  items = EXPERIMENT_REGISTRY.filter((item) => item.id !== "hero"),
  onOpen,
  title = "All experiments",
  description = "Twenty interactive labs covering physics, audio, generative art, and playable experiments.",
}: ExperimentGridProps) {
  return (
    <section className="relative mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-mono tracking-widest text-indigo-300/80">EXPERIMENT LIBRARY</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/60">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onOpen(item.id)}
            className="modern-card modern-card-interactive p-5 text-left"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="modern-pill px-3 py-1 text-[10px] font-mono tracking-widest text-indigo-200">
                {item.label}
              </span>
              <ArrowRight size={18} className="text-white/40" />
            </div>
            <h2 className="mt-4 text-lg font-semibold leading-snug">{item.title}</h2>
            <p className="mt-2 text-sm text-white/50">Open interactive lab</p>
          </button>
        ))}
      </div>
    </section>
  );
}
