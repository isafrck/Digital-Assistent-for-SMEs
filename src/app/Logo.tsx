// Simplified "isa" wordmark: the i-dot is a small apricot tooth, a mint wave underneath.
// [GUESS] The real SVGs (isa-logo.svg, isa-avatar.svg) were not shared yet; swap them in when available.
export function Logo({ dark = false, size = 34 }: { dark?: boolean; size?: number }) {
  const ink = dark ? "#fff" : "#1E3D45";
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
      <svg width={size * 1.9} height={size * 1.35} viewBox="0 0 76 54" aria-label="isa">
        <text x="2" y="40" fontFamily="Nunito, sans-serif" fontWeight={800} fontSize="40" fill={ink}>
          ısa
        </text>
        <g transform="translate(4.5 3)">
          <path d="M1 4c0-3 2-4 4-4 1.5 0 2 1 3 1s1.5-1 3-1c2 0 4 1 4 4 0 4-2 8-3 8s-1-3-4-3-3 3-4 3S1 8 1 4z" fill="#F4A988" />
          <circle cx="5.5" cy="4.5" r="0.8" fill="#1E3D45" />
          <circle cx="10" cy="4.5" r="0.8" fill="#1E3D45" />
        </g>
        <path d="M2 49c8-5 16 5 24 0s16-5 24 0 16 5 24 0" stroke="#9FDCC8" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      <span style={{ fontFamily: "Fraunces, serif", fontStyle: "italic", fontWeight: 500, color: dark ? "#9FDCC8" : "#1E3D45" }}>
        Your dental team assistant
      </span>
    </div>
  );
}

export function Avatar({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#2F8F8B" />
      <path d="M8 12c0-4 3-5 5-5 2 0 2 1 3 1s1-1 3-1c2 0 5 1 5 5 0 5-2 10-4 10s-1-4-4-4-2 4-4 4-4-5-4-10z" fill="#F4A988" />
      <circle cx="13" cy="12.5" r="1" fill="#1E3D45" />
      <circle cx="19" cy="12.5" r="1" fill="#1E3D45" />
      <path d="M14 15.5c1 1 3 1 4 0" stroke="#1E3D45" strokeWidth="1" fill="none" strokeLinecap="round" />
    </svg>
  );
}
