import type { CourseTheme } from "@/lib/mock-data";
import { ASSESSMENT_SECTIONS } from "@/lib/grades";

export type CourseCatalogMeta = {
  theme: CourseTheme;
  code: string;
  title: string;
  credits: number;
  streamGroup: "shared" | "natural" | "social";
  instructor: string;
  description: string;
  focusAreas: string[];
  termLabel: string;
  startedLabel: string;
  scheduleNote: string;
  semester: string;
};

/** Fallback when catalogue API is unavailable */
export const COURSE_CATALOG_FALLBACK: Record<CourseTheme, Omit<CourseCatalogMeta, "theme" | "code" | "title" | "credits" | "streamGroup">> = {
  english: {
    description: "Develop reading, writing, listening and speaking skills aligned with the national Grade 12 English curriculum.",
    focusAreas: ["Composition", "Literature", "Oral communication", "Exam preparation"],
    instructor: "Mrs. Grace Adeyemi",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · continuous assessment + exams",
    semester: "Current Term",
  },
  math: {
    description: "Core mathematics for Grade 12 covering algebra, calculus foundations, statistics and problem-solving.",
    focusAreas: ["Algebra", "Calculus", "Statistics", "Applied problems"],
    instructor: "Mr. Samuel Okafor",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "6 sessions per week · weekly tests and term exams",
    semester: "Current Term",
  },
  ict: {
    description: "Information and communication technology: digital literacy, productivity tools, and programming basics.",
    focusAreas: ["Digital skills", "Spreadsheets", "Programming intro", "Project work"],
    instructor: "Mr. Daniel Adewale",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "4 sessions per week · lab work and practical projects",
    semester: "Current Term",
  },
  physics: {
    description: "Natural-science physics: mechanics, waves, electricity and modern topics with laboratory investigations.",
    focusAreas: ["Mechanics", "Waves", "Electricity", "Practical lab"],
    instructor: "Dr. Halima Bello",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Natural stream elective",
    semester: "Current Term",
  },
  biology: {
    description: "Life sciences for Natural stream students: cell biology, genetics, ecology and human physiology.",
    focusAreas: ["Cell biology", "Genetics", "Ecology", "Human systems"],
    instructor: "Mrs. Chinwe Obi",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Natural stream elective",
    semester: "Current Term",
  },
  chemistry: {
    description: "Atomic structure, bonding, reactions and quantitative chemistry with regular practical sessions.",
    focusAreas: ["Atomic structure", "Reactions", "Organic intro", "Lab skills"],
    instructor: "Dr. Tunde Akinola",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Natural stream elective",
    semester: "Current Term",
  },
  agriculture: {
    description: "Applied agriculture: crop production, soil science, animal husbandry and sustainable farming practices.",
    focusAreas: ["Crop science", "Soil", "Animal husbandry", "Agribusiness"],
    instructor: "Mr. Emeka Nwosu",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "4 sessions per week · Natural stream elective",
    semester: "Current Term",
  },
  geography: {
    description: "Physical and human geography for Social stream: landscapes, population, development and map skills.",
    focusAreas: ["Physical geography", "Human geography", "Maps & GIS", "Field studies"],
    instructor: "Mrs. Lara Ojo",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Social stream elective",
    semester: "Current Term",
  },
  economics: {
    description: "Micro and macro economics, markets, national income and development issues for Social stream learners.",
    focusAreas: ["Microeconomics", "Macroeconomics", "Markets", "Development"],
    instructor: "Mrs. Chiamaka Eze",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Social stream elective",
    semester: "Current Term",
  },
  history: {
    description: "Ethiopian and world history: political change, culture and source-based analysis for Social stream students.",
    focusAreas: ["Ethiopian history", "World history", "Source analysis", "Essay writing"],
    instructor: "Mr. Ibrahim Sule",
    termLabel: "Current Term",
    startedLabel: "September 2025",
    scheduleNote: "5 sessions per week · Social stream elective",
    semester: "Current Term",
  },
};

export const assessmentStructureSummary = () =>
  ASSESSMENT_SECTIONS.map((s) => `${s.label} (${s.weightTotal}%)`).join(" · ");

export const catalogMetaForTheme = (
  theme: CourseTheme,
  row?: Partial<CourseCatalogMeta>,
): CourseCatalogMeta => {
  const fb = COURSE_CATALOG_FALLBACK[theme];
  return {
    theme,
    code: row?.code ?? "",
    title: row?.title ?? "",
    credits: row?.credits ?? 0,
    streamGroup: row?.streamGroup ?? "shared",
    instructor: row?.instructor ?? fb.instructor,
    description: row?.description ?? fb.description,
    focusAreas: row?.focusAreas?.length ? row.focusAreas : fb.focusAreas,
    termLabel: row?.termLabel ?? fb.termLabel,
    startedLabel: row?.startedLabel ?? fb.startedLabel,
    scheduleNote: row?.scheduleNote ?? fb.scheduleNote,
    semester: row?.semester ?? fb.semester,
  };
};
