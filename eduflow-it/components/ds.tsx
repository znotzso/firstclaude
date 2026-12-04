/**
 * EduFlow design-system primitives (stitch/design-system/DESIGN.md):
 * tag pills, elevated panels, avatars, progress bar and ring.
 */
import { initials } from "@/lib/format";
import type { IdeaStatus, TagColor, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { STATUS_META } from "@/lib/workflow";

export const TAG_CLASSES: Record<TagColor | "neutral", string> = {
  blue: "bg-tag-blue text-on-tag-blue",
  amber: "bg-tag-amber text-on-tag-amber",
  violet: "bg-tag-violet text-on-tag-violet",
  rose: "bg-tag-rose text-on-tag-rose",
  emerald: "bg-tag-emerald text-on-tag-emerald",
  neutral: "bg-surface-container text-on-surface-variant",
};

export const TAG_BAR: Record<TagColor | "neutral", string> = {
  blue: "bg-on-tag-blue",
  amber: "bg-on-tag-amber",
  violet: "bg-on-tag-violet",
  rose: "bg-on-tag-rose",
  emerald: "bg-on-tag-emerald",
  neutral: "bg-outline",
};

export function Tag({
  color,
  size = "md",
  className,
  children,
}: {
  color: TagColor | "neutral";
  size?: "sm" | "md";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full whitespace-nowrap",
        size === "md" ? "px-gutter-md py-1 text-label-md" : "px-2 py-0.5 text-label-sm",
        TAG_CLASSES[color],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusTag({
  status,
  size = "md",
}: {
  status: IdeaStatus;
  size?: "sm" | "md";
}) {
  const m = STATUS_META[status];
  return (
    <Tag color={m.tag} size={size}>
      {m.label}
    </Tag>
  );
}

export function SegmentTag({ segment }: { segment: "individual" | "enterprise" }) {
  return segment === "enterprise" ? (
    <Tag color="amber" size="sm">Doanh nghiệp</Tag>
  ) : (
    <Tag color="blue" size="sm">Cá nhân</Tag>
  );
}

export function CodeChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-sm bg-surface-container px-2.5 py-1 font-mono text-mono-sm text-on-surface-variant">
      {children}
    </span>
  );
}

/** White elevated container: the design's `rounded-xl p-gutter-lg shadow-sm`. */
export function Panel({
  className,
  children,
  as: As = "section",
  ...rest
}: {
  className?: string;
  children: React.ReactNode;
  as?: "section" | "div" | "article" | "aside";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <As
      className={cn(
        "flex flex-col gap-gutter-md rounded-xl bg-surface-container-lowest p-gutter-lg shadow-sm",
        className,
      )}
      {...rest}
    >
      {children}
    </As>
  );
}

const AVATAR_TONES = [
  "bg-tag-violet text-on-tag-violet",
  "bg-tag-blue text-on-tag-blue",
  "bg-tag-amber text-on-tag-amber",
  "bg-tag-rose text-on-tag-rose",
  "bg-tag-emerald text-on-tag-emerald",
];

function tone(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

export function UserAvatar({
  user,
  size = 32,
  className,
}: {
  user: Pick<User, "id" | "fullName" | "avatarUrl">;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, fontSize: Math.max(9, size * 0.36) };
  if (user.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatars from OAuth providers
      <img
        src={user.avatarUrl}
        alt={user.fullName}
        title={user.fullName}
        style={style}
        className={cn("shrink-0 rounded-full object-cover", className)}
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <span
      title={user.fullName}
      aria-label={user.fullName}
      role="img"
      style={style}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        tone(user.id),
        className,
      )}
    >
      {initials(user.fullName)}
    </span>
  );
}

export function AvatarStack({
  people,
  max = 3,
}: {
  people: Pick<User, "id" | "fullName" | "avatarUrl">[];
  max?: number;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((p) => (
        <UserAvatar
          key={p.id}
          user={p}
          size={24}
          className="ring-2 ring-surface-container-lowest"
        />
      ))}
      {rest > 0 && (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-semibold text-on-surface-variant ring-2 ring-surface-container-lowest">
          +{rest}
        </span>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  className,
  barClassName,
  label,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high",
        className,
      )}
    >
      <div
        className={cn("h-full rounded-full bg-primary-container", barClassName)}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

/** Circular progress ring from the Kanban side panel. */
export function ProgressRing({
  value,
  caption,
  size = 144,
}: {
  value: number;
  caption: string;
  size?: number;
}) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(v)}% ${caption}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-surface-container-high"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="stroke-primary-container transition-[stroke-dashoffset] duration-surface-enter ease-surface-enter"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-headline text-headline-lg tabular-nums">{Math.round(v)}%</span>
        <span className="text-body-sm text-on-surface-variant">{caption}</span>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-outline-variant p-gutter-lg text-center">
      <span className="material-symbols-rounded text-[28px] text-outline" aria-hidden>
        {icon}
      </span>
      <p className="text-title-sm">{title}</p>
      {children && <div className="text-body-sm text-on-surface-variant">{children}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
      <div>
        <h1 className="font-headline text-headline-lg">{title}</h1>
        {description && (
          <p className="text-body-md text-on-surface-variant">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-gutter-sm">{actions}</div>}
    </div>
  );
}
