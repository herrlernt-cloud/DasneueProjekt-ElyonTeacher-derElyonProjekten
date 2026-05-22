import * as React from "react";
import { cn } from "@/lib/utils";

type Props = React.ComponentPropsWithoutRef<"div"> & {
  contentClassName?: string;
};

/** White → light green panel with soft radial accents (matches teacher sign-in). */
export function TeacherPortalCard({
  children,
  className,
  contentClassName,
  ...props
}: Props) {
  return (
    <div
      className={cn(
        "tg-form-panel relative overflow-hidden rounded-3xl border border-[#1b4d22]/12 shadow-sm",
        className,
      )}
      {...props}
    >
      <div className="tg-form-panel-glow rounded-3xl" aria-hidden />
      <div className={cn("relative z-10", contentClassName)}>{children}</div>
    </div>
  );
}
