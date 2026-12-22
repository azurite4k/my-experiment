"use client";

import { House, LayoutGrid, Info } from "lucide-react";

export type AppTab = "home" | "experiments" | "about";

interface BottomNavProps {
  active: AppTab;
  onNavigate: (tab: AppTab) => void;
}

const ITEMS = [
  { id: "home", label: "Home", icon: House },
  { id: "experiments", label: "Experiments", icon: LayoutGrid },
  { id: "about", label: "About", icon: Info },
] as const;

export default function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-4 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2"
      aria-label="Main navigation"
    >
      <div
        className="modern-pill flex items-center gap-1 p-1.5 shadow-lg"
        style={{ background: "rgba(24, 24, 27, 0.96)" }}
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
                isActive ? "text-white" : "text-white/55 hover:text-white"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              {isActive && (
                <span className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-lg" />
              )}
              <Icon size={16} className="relative" />
              <span className="relative">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
