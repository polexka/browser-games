import React, { useEffect, useState } from "react";

type Props = {
  open: boolean;
  kind: "words" | "playing";
  message: string;
};

type Particle = {
  id: number;
  symbol: string;
  left: number;
  delay: number;
  duration: number;
  rotate: number;
  size: number;
};

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildParticles(kind: Props["kind"]): Particle[] {
  const symbols =
    kind === "playing"
      ? ["♠", "♥", "♦", "♣", "🂡", "🂱", "🃁", "🃑"]
      : ["🌿", "💻", "👥", "🍽️", "🂠"];

  return Array.from({ length: 42 }, (_, id) => ({
    id,
    symbol: randomFrom(symbols),
    left: Math.round(Math.random() * 100),
    delay: Math.random() * 1.2,
    duration: 2.8 + Math.random() * 2.4,
    rotate: -40 + Math.random() * 80,
    size: 20 + Math.round(Math.random() * 18),
  }));
}

export const WinCelebration: React.FC<Props> = ({ open, kind, message }) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      setParticles(buildParticles(kind));
    });
    return () => cancelAnimationFrame(id);
  }, [open, kind]);

  if (!open) return null;

  return (
    <div className="win-overlay" aria-hidden>
      <div className="win-rain">
        {particles.map(p => (
          <span
            key={p.id}
            className="win-card"
            style={
              {
                "--x": `${p.left}%`,
                "--delay": `${p.delay}s`,
                "--dur": `${p.duration}s`,
                "--rot": `${p.rotate}deg`,
                "--size": `${p.size}px`,
              } as React.CSSProperties
            }
          >
            {p.symbol}
          </span>
        ))}
      </div>
      <div className="win-banner">{message}</div>
    </div>
  );
};
