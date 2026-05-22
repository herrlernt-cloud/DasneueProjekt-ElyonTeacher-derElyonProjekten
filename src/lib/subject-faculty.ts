import type { CourseTheme } from "@/lib/mock-data";

/** Subject teacher shown on dashboard and course views */
export const SUBJECT_FACULTY: Record<CourseTheme, string> = {
  english: "Mrs. Grace Adeyemi",
  math: "Mr. Samuel Okafor",
  physics: "Dr. Halima Bello",
  biology: "Mrs. Chinwe Obi",
  chemistry: "Dr. Tunde Akinola",
  history: "Mr. Ibrahim Sule",
  geography: "Mrs. Lara Ojo",
  economics: "Mrs. Chiamaka Eze",
  ict: "Mr. Daniel Adewale",
  agriculture: "Mr. Emeka Nwosu",
};

export const getSubjectInstructor = (theme: CourseTheme): string =>
  SUBJECT_FACULTY[theme] ?? "Faculty";
