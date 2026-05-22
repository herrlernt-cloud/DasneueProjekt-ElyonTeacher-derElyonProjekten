import {
  BookOpen, Calculator, Atom, Leaf, FlaskConical,
  Landmark, Globe2, TrendingUp, Cpu, Sprout,
  type LucideIcon,
} from "lucide-react";
import type { CourseTheme } from "@/lib/mock-data";

export type ThemeStyle = {
  gradient: string;     // gradient stops, e.g. "from-blue-500 to-indigo-600"
  heroGradient: string; // bg-gradient for hero header
  iconBg: string;
  iconColor: string;
  ring: string;
  cardBg: string;       // soft tint overlay
  Icon: LucideIcon;
  label: string;
};

export const COURSE_THEMES: Record<CourseTheme, ThemeStyle> = {
  english:     { gradient: "from-rose-500 to-pink-600",       heroGradient: "bg-gradient-to-br from-rose-600 via-rose-700 to-pink-800",         iconBg: "bg-rose-500/15",    iconColor: "text-rose-600",    ring: "hover:border-rose-400/50",     cardBg: "bg-rose-500/[0.06]",    Icon: BookOpen,     label: "English"    },
  math:        { gradient: "from-blue-500 to-indigo-600",     heroGradient: "bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800",       iconBg: "bg-blue-500/15",    iconColor: "text-blue-600",    ring: "hover:border-blue-400/50",     cardBg: "bg-blue-500/[0.06]",    Icon: Calculator,   label: "Mathematics"},
  physics:     { gradient: "from-violet-500 to-purple-600",   heroGradient: "bg-gradient-to-br from-violet-600 via-violet-700 to-purple-800",   iconBg: "bg-violet-500/15",  iconColor: "text-violet-600",  ring: "hover:border-violet-400/50",   cardBg: "bg-violet-500/[0.06]",  Icon: Atom,         label: "Physics"    },
  biology:     { gradient: "from-emerald-500 to-green-600",   heroGradient: "bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800",  iconBg: "bg-emerald-500/15", iconColor: "text-emerald-600", ring: "hover:border-emerald-400/50",  cardBg: "bg-emerald-500/[0.06]", Icon: Leaf,         label: "Biology"    },
  chemistry:   { gradient: "from-orange-500 to-red-600",      heroGradient: "bg-gradient-to-br from-orange-600 via-orange-700 to-red-800",      iconBg: "bg-orange-500/15",  iconColor: "text-orange-600",  ring: "hover:border-orange-400/50",   cardBg: "bg-orange-500/[0.06]",  Icon: FlaskConical, label: "Chemistry"  },
  history:     { gradient: "from-amber-500 to-yellow-600",    heroGradient: "bg-gradient-to-br from-amber-600 via-amber-700 to-yellow-800",     iconBg: "bg-amber-500/15",   iconColor: "text-amber-700",   ring: "hover:border-amber-400/50",    cardBg: "bg-amber-500/[0.06]",   Icon: Landmark,     label: "History"    },
  geography:   { gradient: "from-cyan-500 to-teal-600",       heroGradient: "bg-gradient-to-br from-cyan-600 via-cyan-700 to-teal-800",         iconBg: "bg-cyan-500/15",    iconColor: "text-cyan-700",    ring: "hover:border-cyan-400/50",     cardBg: "bg-cyan-500/[0.06]",    Icon: Globe2,       label: "Geography"  },
  economics:   { gradient: "from-yellow-500 to-amber-600",    heroGradient: "bg-gradient-to-br from-yellow-600 via-amber-700 to-amber-800",     iconBg: "bg-yellow-500/15",  iconColor: "text-yellow-700",  ring: "hover:border-yellow-400/50",   cardBg: "bg-yellow-500/[0.06]",  Icon: TrendingUp,   label: "Economics"  },
  ict:         { gradient: "from-sky-500 to-blue-700",        heroGradient: "bg-gradient-to-br from-sky-600 via-sky-700 to-blue-900",           iconBg: "bg-sky-500/15",     iconColor: "text-sky-600",     ring: "hover:border-sky-400/50",      cardBg: "bg-sky-500/[0.06]",     Icon: Cpu,          label: "ICT"        },
  agriculture: { gradient: "from-lime-500 to-green-700",      heroGradient: "bg-gradient-to-br from-lime-600 via-green-700 to-green-900",       iconBg: "bg-lime-500/15",    iconColor: "text-lime-700",    ring: "hover:border-lime-400/50",     cardBg: "bg-lime-500/[0.06]",    Icon: Sprout,       label: "Agriculture"},
};
