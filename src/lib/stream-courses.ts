import type { Course, CourseTheme } from "@/lib/mock-data";

export const SCHOOL_DISPLAY_NAME =
  "Meskaye Hizunan Medhanealem Monastery School";

export type StreamKind = "natural" | "social";

const SHARED_THEMES: CourseTheme[] = ["english", "math", "ict"];
const NATURAL_THEMES: CourseTheme[] = ["physics", "biology", "chemistry", "agriculture"];
const SOCIAL_THEMES: CourseTheme[] = ["geography", "economics", "history"];

export const parseStream = (raw: string | null | undefined): StreamKind => {
  const normalized = (raw ?? "").trim().toUpperCase();
  if (normalized.includes("SOCIAL")) return "social";
  return "natural";
};

export const formatStreamLabel = (kind: StreamKind): string =>
  kind === "natural" ? "Natural Sciences" : "Social Sciences";

export const formatSchoolName = (raw: string | null | undefined): string => {
  const value = (raw ?? "").trim();
  if (!value) return SCHOOL_DISPLAY_NAME;

  const upper = value.toUpperCase();
  if (
    upper === "M" ||
    upper.includes("MESKAYE") ||
    upper.includes("MEDHANE") ||
    upper.includes("HIZUNAN")
  ) {
    return SCHOOL_DISPLAY_NAME;
  }

  return value;
};

export const streamThemes = (stream: StreamKind): CourseTheme[] => [
  ...SHARED_THEMES,
  ...(stream === "natural" ? NATURAL_THEMES : SOCIAL_THEMES),
];

export const filterCoursesByStream = (
  courses: Course[],
  stream: StreamKind,
): Course[] => {
  const allowed = new Set(streamThemes(stream));
  return courses.filter((course) => allowed.has(course.theme));
};

export const groupCoursesForStream = (courses: Course[], stream: StreamKind) => {
  const shared = courses.filter((c) => SHARED_THEMES.includes(c.theme));
  const streamOnly = courses.filter((c) =>
    stream === "natural"
      ? NATURAL_THEMES.includes(c.theme)
      : SOCIAL_THEMES.includes(c.theme),
  );
  return {
    shared,
    streamOnly,
    streamLabel: formatStreamLabel(stream),
    streamSectionTitle: stream === "natural" ? "Natural Sciences" : "Social Sciences",
  };
};
