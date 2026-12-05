/** Plimsoll disc: the load line mark painted on a ship's hull. */
export function Logo({ size = 32, light = false }: { size?: number; light?: boolean }) {
  const ring = light ? "#f3efe6" : "#0b1f33";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11" fill="none" stroke={ring} strokeWidth="2.6" />
      <rect x="1.5" y="14.6" width="29" height="2.8" rx="0.6" fill="#cf3b2f" />
      <rect x="15" y="3" width="2" height="7" fill={ring} opacity="0.55" />
    </svg>
  );
}
