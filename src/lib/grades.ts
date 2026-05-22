import type { AssessmentRow } from "@/lib/mock-data";

/** Shown when a grade or score has not been published yet */
export const GRADE_NOT_AVAILABLE = "Not Available";

/** Short label for themed UI badges on course cards */
export const GRADE_NOT_AVAILABLE_LABEL = "Not available";

/** Shown when admin has disabled all courses for the student */
export const COURSE_RESULTS_NOT_AVAILABLE = "Course Results are not available";

/** Shown when admin has not revealed grades for this student yet */
export const GRADES_NOT_REVEALED = "Your grades have not been published yet";

/** @deprecated Use GRADE_NOT_AVAILABLE */
export const NG = GRADE_NOT_AVAILABLE;

export const isGradeNotAvailable = (value: string | null | undefined): boolean =>
  value === GRADE_NOT_AVAILABLE || value === "NG" || value === "—";

export type AssessmentSectionId = "quiz-test" | "other-modalities" | "mid-term" | "final-exam";

export type AssessmentComponentDef = {
  component: string;
  weight: number;
  sectionId: AssessmentSectionId;
};

/** Matches school continuous assessment / exam breakdown (100% total) */
export const ASSESSMENT_COMPONENTS: AssessmentComponentDef[] = [
  { component: "Test 1", weight: 1, sectionId: "quiz-test" },
  { component: "Test 2", weight: 2, sectionId: "quiz-test" },
  { component: "Test 3", weight: 1, sectionId: "quiz-test" },
  { component: "Test 4", weight: 2, sectionId: "quiz-test" },
  { component: "C/W", weight: 2, sectionId: "other-modalities" },
  { component: "H/W", weight: 2, sectionId: "other-modalities" },
  { component: "G/W", weight: 3, sectionId: "other-modalities" },
  { component: "C/P", weight: 3, sectionId: "other-modalities" },
  { component: "PR. Reading", weight: 2, sectionId: "other-modalities" },
  { component: "PR. Listening", weight: 1, sectionId: "other-modalities" },
  { component: "AS.", weight: 4, sectionId: "other-modalities" },
  { component: "PRO.", weight: 4, sectionId: "other-modalities" },
  { component: "F/T", weight: 3, sectionId: "other-modalities" },
  { component: "Mid", weight: 20, sectionId: "mid-term" },
  { component: "Final", weight: 50, sectionId: "final-exam" },
];

export const ASSESSMENT_SECTIONS: {
  id: AssessmentSectionId;
  label: string;
  description: string;
  weightTotal: number;
}[] = [
  {
    id: "quiz-test",
    label: "Quiz / Test",
    description: "Tests 1–4 (continuous assessment)",
    weightTotal: 6,
  },
  {
    id: "other-modalities",
    label: "Other modalities",
    description: "C/W, H/W, G/W, C/P, practical, assignment, project & F/T",
    weightTotal: 24,
  },
  {
    id: "mid-term",
    label: "Mid-term",
    description: "Mid-semester examination",
    weightTotal: 20,
  },
  {
    id: "final-exam",
    label: "Final",
    description: "Final examination",
    weightTotal: 50,
  },
];

export const CONTINUOUS_ASSESSMENT_WEIGHT = 50;

export const buildEmptyAssessments = (): AssessmentRow[] =>
  ASSESSMENT_COMPONENTS.map(({ component, weight }) => ({
    component,
    weight,
    score: null,
  }));

export const mergeAssessmentsWithSchema = (
  rows: AssessmentRow[] | undefined,
): AssessmentRow[] => {
  const byName = new Map((rows ?? []).map((r) => [r.component, r]));
  return ASSESSMENT_COMPONENTS.map(({ component, weight }) => {
    const existing = byName.get(component);
    return {
      component,
      weight,
      score: existing?.score ?? null,
    };
  });
};

export const groupAssessmentsBySection = (
  assessments: AssessmentRow[],
): { section: (typeof ASSESSMENT_SECTIONS)[number]; rows: AssessmentRow[] }[] =>
  ASSESSMENT_SECTIONS.map((section) => ({
    section,
    rows: assessments.filter((row) =>
      ASSESSMENT_COMPONENTS.some(
        (c) => c.component === row.component && c.sectionId === section.id,
      ),
    ),
  }));

export const sectionTotals = (rows: AssessmentRow[]) => {
  const totalWeight = rows.reduce((a, r) => a + r.weight, 0);
  const hasUngraded = rows.some((r) => isUngraded(r.score));
  const totalScore = rows.reduce((a, r) => a + (r.score ?? 0), 0);
  const percentage = hasUngraded || totalWeight === 0 ? null : (totalScore / totalWeight) * 100;
  return { totalWeight, totalScore, hasUngraded, percentage };
};

export const isUngraded = (score: number | null | undefined): boolean =>
  score === null || score === undefined;

/** True when at least one assessment component has a saved score. */
export const hasSubmittedGrades = (assessments: AssessmentRow[]): boolean =>
  assessments.some((r) => !isUngraded(r.score));

export const formatScore = (score: number | null | undefined, weight: number): string =>
  isUngraded(score) ? GRADE_NOT_AVAILABLE : `${Number(score).toFixed(1)}/${weight}`;

export const componentPercent = (
  score: number | null | undefined,
  weight: number,
): string => {
  if (isUngraded(score)) return GRADE_NOT_AVAILABLE;
  return `${((Number(score) / weight) * 100).toFixed(0)}%`;
};

export const courseTotals = (assessments: AssessmentRow[]) => {
  const totalWeight = assessments.reduce((a, r) => a + r.weight, 0);
  const hasUngraded = assessments.some((r) => isUngraded(r.score));
  const totalScore = assessments.reduce((a, r) => a + (r.score ?? 0), 0);
  const percentage = hasUngraded ? null : (totalScore / totalWeight) * 100;
  return { totalWeight, totalScore, hasUngraded, percentage };
};

/** Progress based on published components only (for partial grading) */
export const publishedCourseProgress = (assessments: AssessmentRow[]) => {
  const graded = assessments.filter((r) => !isUngraded(r.score));
  const totalWeight = assessments.reduce((a, r) => a + r.weight, 0);
  const gradedWeight = graded.reduce((a, r) => a + r.weight, 0);
  const gradedScore = graded.reduce((a, r) => a + (r.score ?? 0), 0);
  return {
    gradedCount: graded.length,
    totalCount: assessments.length,
    hasAnyGraded: graded.length > 0,
    partialPercentage:
      totalWeight === 0 ? 0 : (gradedScore / totalWeight) * 100,
    gradedWeight,
    gradedScore,
    totalWeight,
  };
};

export const courseProgressLabel = (
  assessments: AssessmentRow[],
  percentage: number | null,
): string => {
  const { hasUngraded } = courseTotals(assessments);
  if (!hasUngraded && percentage !== null) {
    return `${Math.round(percentage)}%`;
  }
  const published = publishedCourseProgress(assessments);
  if (!published.hasAnyGraded) return GRADE_NOT_AVAILABLE;
  return `${published.gradedCount} of ${published.totalCount} published`;
};

export const letterGrade = (percentage: number | null): string => {
  if (percentage === null) return GRADE_NOT_AVAILABLE;
  if (percentage >= 90) return "A";
  if (percentage >= 85) return "A-";
  if (percentage >= 80) return "B+";
  if (percentage >= 75) return "B";
  if (percentage >= 70) return "B-";
  if (percentage >= 65) return "C+";
  if (percentage >= 60) return "C";
  if (percentage >= 55) return "C-";
  if (percentage >= 50) return "D";
  return "F";
};

export const formatGpa = (values: (number | null)[]): string => {
  const graded = values.filter((v): v is number => v !== null);
  if (graded.length === 0) return GRADE_NOT_AVAILABLE;
  const avg = graded.reduce((a, b) => a + b, 0) / graded.length;
  return (avg / 25).toFixed(2);
};

/** Map percentage (0–100) to 4.0-scale point for GPA rollup */
export const percentageToGpaPoint = (percentage: number): number =>
  Math.round((percentage / 25) * 100) / 100;

/** Continuous (quiz + modalities + mid) vs final split for dashboard summaries */
export const splitCourseResults = (assessments: AssessmentRow[]) => {
  const continuousIds: AssessmentSectionId[] = ["quiz-test", "other-modalities", "mid-term"];
  const continuousNames = new Set(
    ASSESSMENT_COMPONENTS.filter((c) => continuousIds.includes(c.sectionId)).map(
      (c) => c.component,
    ),
  );
  const finalNames = new Set(
    ASSESSMENT_COMPONENTS.filter((c) => c.sectionId === "final-exam").map((c) => c.component),
  );
  const continuous = assessments.filter((r) => continuousNames.has(r.component));
  const final = assessments.filter((r) => finalNames.has(r.component));
  return {
    continuous: sectionTotals(continuous),
    final: sectionTotals(final),
  };
};
