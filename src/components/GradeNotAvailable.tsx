import type { ThemeStyle } from "@/lib/course-themes";
import { GRADE_NOT_AVAILABLE, GRADE_NOT_AVAILABLE_LABEL } from "@/lib/grades";
import { cn } from "@/lib/utils";

type GradeNotAvailableProps = {
  theme: ThemeStyle;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "hero" | "grade";
  /** Use on subject hero headers (gradient background) */
  onDark?: boolean;
  /** Themed gradient badge (dashboard course cards) */
  variant?: "soft" | "themed";
};

const sizeMap = {
  xs: "text-[8px] px-1.5 py-0.5 tracking-[0.08em]",
  sm: "text-[9px] px-2 py-1 tracking-[0.1em] max-w-[4.5rem]",
  md: "text-[10px] px-2.5 py-1.5 tracking-[0.12em] max-w-[5.5rem]",
  lg: "text-xs px-3 py-2 tracking-[0.14em] max-w-[6.5rem]",
  hero: "text-sm px-4 py-2.5 tracking-[0.16em] max-w-none",
  grade: "h-14 min-w-[4.75rem] px-2.5 text-[10px] uppercase tracking-[0.12em]",
};

const themedSizeMap = {
  xs: "text-[9px] px-2 py-0.5 rounded-lg",
  sm: "text-[10px] px-2.5 py-1 rounded-lg",
  md: "text-[11px] px-3 py-1.5 rounded-xl",
  lg: "text-xs px-3.5 py-2 rounded-xl",
  hero: "text-sm px-4 py-2.5 rounded-xl",
  grade: "h-14 min-w-[4.75rem] px-2.5 text-[10px] uppercase tracking-[0.12em] rounded-2xl",
};

export const GradeNotAvailable = ({
  theme,
  className,
  size = "md",
  onDark = false,
  variant = "soft",
}: GradeNotAvailableProps) => {
  const label = variant === "themed" ? GRADE_NOT_AVAILABLE_LABEL : GRADE_NOT_AVAILABLE;

  if (variant === "themed") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center bg-gradient-to-br font-display font-bold text-white text-center shadow-sm",
          theme.gradient,
          themedSizeMap[size] ?? themedSizeMap.md,
          className,
        )}
      >
        {label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-xl border font-bold uppercase leading-tight text-center shadow-sm",
        onDark
          ? "border-white/35 bg-white/15 text-white backdrop-blur-sm"
          : [theme.iconBg, theme.iconColor, "border-current/30"],
        sizeMap[size],
        className,
      )}
    >
      {label}
    </span>
  );
};

export const GradeNotAvailableText = ({
  theme,
  className,
  onDark = false,
  variant = "soft",
}: {
  theme: ThemeStyle;
  className?: string;
  onDark?: boolean;
  variant?: "soft" | "themed";
}) => (
  <span
    className={cn(
      "font-semibold",
      onDark ? "text-white/90" : theme.iconColor,
      className,
    )}
  >
    {variant === "themed" ? GRADE_NOT_AVAILABLE_LABEL : GRADE_NOT_AVAILABLE}
  </span>
);
