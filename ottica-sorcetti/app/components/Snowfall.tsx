
"use client";

import { usePathname } from "next/navigation";

const snowflakes = Array.from({ length: 32 }, (_, index) => ({
  id: index,
  left:
    index % 2 === 0
      ? `${(index * 17) % 12}%`
      : `${88 + ((index * 19) % 12)}%`,
  delay: `${(index * 0.8) % 15}s`,
  duration: `${9 + (index % 8)}s`,
  size: `${8 + (index % 5) * 3}px`,
}));

export default function Snowfall() {
  const pathname = usePathname();

  if (pathname.startsWith("/Admin")) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {snowflakes.map((flake) => (
        <span
          key={flake.id}
          className="snowflake absolute top-[-30px] select-none text-slate-300"
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            fontSize: flake.size,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
