import { cx } from "./ui";

// The Lexita mark: an orange tie folded into an "L", redrawn as a
// vector from the brand artwork so it stays sharp at any size.
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cx("shrink-0", className)}
      role="img"
      aria-label="Lexita"
    >
      <rect width="100" height="100" rx="24" fill="#0F1B2E" />
      <g transform="translate(10 9) scale(0.82)">
        {/* Knot */}
        <path
          d="M16.5 1.5h19.4c1.3 0 2.1 1.3 1.6 2.5l-5 11.2c-.3.7-1 1.1-1.7 1.1h-9.6c-.7 0-1.4-.4-1.7-1.1L14.9 4c-.5-1.2.3-2.5 1.6-2.5Z"
          fill="#E8620F"
        />
        {/* Blade, bending into the foot of the L */}
        <path
          d="M21.4 19.5h10.2c2.6 17 4.3 36.4 4.5 55.5l39.6-.6c.6 0 1.2.3 1.6.7l9.4 10.6c.6.7.6 1.8 0 2.5l-9.6 10.4c-.4.4-1 .7-1.6.7L38.5 98C24 97.6 14.4 88.8 14.4 70V62C14.6 46 17.2 31 21.4 19.5Z"
          fill="#E8620F"
        />
        {/* Fold */}
        <path
          d="M14.6 61.5C19.5 70 28.5 74.5 36.1 75.6c3.6 8.5 8.4 16.3 14.4 21.8"
          fill="none"
          stroke="#8A3208"
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("flex items-center gap-2.5 text-navy-700", className)}>
      <LogoMark />
      <span className="text-lg font-bold tracking-[0.14em] uppercase">Lexita</span>
    </span>
  );
}
