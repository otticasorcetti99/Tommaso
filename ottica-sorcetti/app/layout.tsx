
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const snowflakes = Array.from({ length: 65 }, (_, index) => ({
  id: index,
  left: `${(index * 37 + 13) % 100}%`,
  delay: `${(index * 0.8) % 15}s`,
  duration: `${9 + (index % 8)}s`,
  desktopSize: `${8 + (index % 5) * 3}px`,
  mobileSize: `${5 + (index % 3) * 2}px`,
}));

export const metadata: Metadata = {
  title: "Ottica Sorcetti",
  description: "Portale prenotazioni Ottica Sorcetti",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">

        {/* EFFETTO NEVE RESPONSIVE */}
        <div
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
          aria-hidden="true"
        >
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className={`snowflake snowflake-${flake.id} absolute top-[-30px] select-none text-slate-300`}
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                fontSize: flake.desktopSize,
              }}
            >
              ❄
            </span>
          ))}
        </div>

        {children}
      </body>
    </html>
  );
}
