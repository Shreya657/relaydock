"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  "Zero Dropped Events",
  "Instant Local Tunnels",
  "Cryptographic Trust",
  "1-Click Payload Replay",
];

export function HeroTitle() {
  const [index, setIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsExiting(true);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % PHRASES.length);
        setIsExiting(false);
      }, 250);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl md:text-7xl">
      <span className="block">Ship Webhooks with</span>
      <span
        className={`mt-1 inline-block text-emerald-400 transition-all duration-300 ${
          isExiting ? "-translate-y-2 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        {PHRASES[index]}
      </span>
    </h1>
  );
}