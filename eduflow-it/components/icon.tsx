import { cn } from "@/lib/utils";

/** Material Symbols Rounded glyph, as used throughout the Stitch designs. */
export function Icon({
  name,
  filled,
  className,
  label,
}: {
  name: string;
  filled?: boolean;
  className?: string;
  /** Accessible label; omit for decorative icons. */
  label?: string;
}) {
  return (
    <span
      className={cn("material-symbols-rounded shrink-0", className)}
      data-filled={filled ? "true" : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      {name}
    </span>
  );
}
