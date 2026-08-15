interface LogoProps {
  /** "light" = texto blanco para fondos oscuros; "dark" = navy para fondos claros. */
  variant?: "light" | "dark";
  height?: number;
  className?: string;
}

/**
 * Recreación vectorial del logotipo de PPT HR Solutions:
 * wordmark "PPT", regla emerald y bajada "HR SOLUTIONS".
 */
export function Logo({ variant = "dark", height = 34, className }: LogoProps) {
  const text = variant === "light" ? "#ffffff" : "var(--color-navy-900)";
  const accent =
    variant === "light"
      ? "var(--color-emerald-400)"
      : "var(--color-emerald-500)";

  return (
    <svg
      className={className}
      viewBox="0 0 200 76"
      height={height}
      width={(height * 200) / 76}
      role="img"
      aria-label="PPT HR Solutions"
      style={{ display: "block" }}
    >
      <text
        x="100"
        y="42"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontWeight="800"
        fontSize="48"
        letterSpacing="2"
        fill={text}
      >
        PPT
      </text>
      <rect x="42" y="49" width="116" height="5" rx="2.5" fill={accent} />
      <text
        x="103"
        y="71"
        textAnchor="middle"
        fontFamily="var(--font-sans)"
        fontWeight="600"
        fontSize="15"
        letterSpacing="6"
        fill={text}
      >
        HR SOLUTIONS
      </text>
    </svg>
  );
}
