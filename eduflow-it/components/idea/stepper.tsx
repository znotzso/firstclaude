import { Icon } from "@/components/icon";
import type { Step } from "@/lib/workflow";
import { cn } from "@/lib/utils";

const STEP_ICON: Record<string, string> = {
  proposal: "lightbulb",
  building: "construction",
  review: "rate_review",
  b2b: "hourglass_top",
  launch: "rocket_launch",
};

/** Approval pipeline stepper from the idea detail design. */
export function Stepper({
  steps,
  notes,
  title,
}: {
  steps: Step[];
  notes: Record<string, string>;
  title: string;
}) {
  return (
    <div className="border-t border-surface-container-high pt-gutter-sm">
      <h2 className="mb-gutter-md text-title-sm">{title}</h2>
      <ol
        className={cn(
          "grid grid-cols-1 gap-gutter-sm sm:grid-cols-2",
          steps.length === 5 ? "2xl:grid-cols-5" : "lg:grid-cols-4",
        )}
      >
        {steps.map((s, i) => {
          const done = s.state === "done";
          const current = s.state === "current";
          const blocked = s.state === "blocked";
          return (
            <li
              key={s.key}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex items-center gap-gutter-sm rounded-md p-gutter-sm",
                done && "bg-tag-emerald text-on-tag-emerald",
                current && "bg-tag-amber text-on-tag-amber ring-2 ring-warning",
                s.state === "upcoming" && "bg-surface-container text-on-surface-variant",
                blocked && "bg-tag-rose text-on-tag-rose",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full",
                  done && "bg-success text-on-success",
                  current && "bg-warning text-on-warning",
                  s.state === "upcoming" && "bg-surface-container-highest text-on-surface-variant",
                  blocked && "bg-on-tag-rose text-white",
                )}
              >
                <Icon
                  name={done ? "check" : blocked ? "block" : STEP_ICON[s.key] ?? "circle"}
                  className="text-[16px]"
                />
              </span>
              <div className="min-w-0">
                <p className="text-label-md">
                  {i + 1}. {s.label}
                </p>
                <p className="truncate text-body-sm">
                  {notes[s.key] ?? (done ? "Hoàn tất" : current ? "Đang thực hiện" : blocked ? "Đã đóng" : "Chưa bắt đầu")}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
