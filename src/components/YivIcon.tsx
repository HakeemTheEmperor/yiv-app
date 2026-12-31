// The YIV icon (decisions/0022, docs/brand.md; source
// yiv-hq/design/reference/brand-mark.html). A rounded oxblood tile with a paper
// framed "Y" — one filled mark that stays legible on any background. It drops
// the crop corners at ≤20px (Y only) so it never muddies at favicon size.
// Brand colours are fixed (a filled tile does not track the theme).
export interface YivIconProps {
  /** Rendered size in px (the SVG viewBox is a fixed 64 grid). */
  size?: number;
  /** Accessible label; omit (null) to mark the icon decorative. */
  title?: string | null;
  className?: string;
}

const TILE = "#8a2432"; // oxblood
const MARK = "#f4e9df"; // paper
const CORNERS =
  "M12 12h7M12 12v7M52 12h-7M52 12v7M12 52h7M12 52v-7M52 52h-7M52 52v-7";

export function YivIcon({ size = 32, title = "YIV", className }: YivIconProps) {
  const withCorners = size > 20;
  const labelled = title != null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? title : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      <rect width="64" height="64" rx="14" fill={TILE} />
      {withCorners && (
        <path d={CORNERS} fill="none" stroke={MARK} strokeWidth="2.5" />
      )}
      <text
        x="32"
        y={withCorners ? 45 : 46}
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="600"
        fontSize={withCorners ? 38 : 44}
        fill={MARK}
        textAnchor="middle"
      >
        Y
      </text>
    </svg>
  );
}
