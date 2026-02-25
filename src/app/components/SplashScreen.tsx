"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface SplashScreenProps {
  onFinished: () => void;
  minDuration?: number;
}

export default function SplashScreen({ onFinished, minDuration = 1000 }: SplashScreenProps) {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, minDuration);

    const removeTimer = setTimeout(() => {
      onFinished();
    }, minDuration + 400); // 400ms for fade-out animation

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [onFinished, minDuration]);

  return (
    <div
      className={[
        "fixed inset-0 z-[9999]",
        "flex flex-col items-center justify-center gap-10",
        "bg-emerald-50",
        "transition-opacity duration-500",
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Loading JanaSewa"
    >
      {/* Background glow effects */}
      <div className="pointer-events-none absolute -top-32 -left-20 h-[500px] w-[500px] rounded-full bg-[rgba(34,197,94,0.18)] blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-[400px] w-[400px] rounded-full bg-[rgba(16,185,129,0.16)] blur-[140px]" />

      {/* Logo */}
      <div className="relative z-10 flex flex-col items-center gap-8">
        <div className="flex h-[clamp(120px,25vw,180px)] w-[clamp(120px,25vw,180px)] items-center justify-center rounded-3xl bg-white/90 shadow-xl ring-1 ring-emerald-100">
          <Image
            src="/logo.png"
            alt="JanaSewa"
            width={180}
            height={180}
            priority
            className="h-24 w-24 md:h-32 md:w-32 object-contain"
          />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-3xl md:text-4xl font-semibold tracking-tight text-emerald-700">
            JanaSewa
          </span>
          <span className="text-sm md:text-base text-slate-600">
             — Transparent Giving
          </span>
        </div>
      </div>

      {/* Loading indicator */}
      <div className="relative z-10 w-56 md:w-72">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-100/80">
          <div className="h-full w-1/3 animate-[loading_1.2s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-300" />
        </div>
      </div>
    </div>
  );
}
