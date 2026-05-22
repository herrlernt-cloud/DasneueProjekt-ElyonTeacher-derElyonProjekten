import { supabaseRpc } from "@/lib/supabase";
import type { AssessmentRow, Course, CourseTheme } from "@/lib/mock-data";
import {
  letterGrade,
  courseTotals,
  courseProgressLabel,
  mergeAssessmentsWithSchema,
  percentageToGpaPoint,
  publishedCourseProgress,
  GRADE_NOT_AVAILABLE,
  COURSE_RESULTS_NOT_AVAILABLE,
  GRADES_NOT_REVEALED,
} from "@/lib/grades";
import type { CourseCatalogMeta } from "@/lib/course-catalog";
import { getSubjectInstructor } from "@/lib/subject-faculty";
import type { StudentRecord } from "@/lib/auth";
import {
  formatStreamLabel,
  parseStream,
  type StreamKind,
} from "@/lib/stream-courses";

export type AdminStudent = {
  admissionId: number;
  fullName: string;
  section: string;
  stream: string | null;
  school: string | null;
  rollNumber: number | null;
  phone: string | null;
  password: string | null;
  gradesRevealed: boolean;
};

export type SubjectSetting = {
  theme: CourseTheme;
  code: string;
  title: string;
  streamGroup: "shared" | "natural" | "social";
  credits: number;
  isEnabled: boolean;
  instructor: string;
  description: string;
  focusAreas: string[];
  termLabel: string;
  startedLabel: string;
  scheduleNote: string;
  semester: string;
};

type RawAssessment = {
  component: string;
  weight: number;
  score: number | null;
};

type RawCourse = {
  id: string;
  theme: CourseTheme;
  code: string;
  title: string;
  credits: number;
  semester: string;
  instructor?: string;
  assessments: RawAssessment[];
  missing_count: number;
  total_score: number;
  total_weight: number;
};

type AcademicPayload = {
  student_found?: boolean;
  stream_kind: StreamKind;
  grades_revealed?: boolean;
  profile?: Record<string, unknown>;
  courses: RawCourse[];
};

export const profileFromPayload = (profile: Record<string, unknown>): StudentRecord => ({
  admissionId: Number(profile.admission_id),
  firstName: profile.first_name != null ? String(profile.first_name) : null,
  lastName: profile.last_name != null ? String(profile.last_name) : null,
  fullName: String(profile.full_name ?? "Student"),
  section: profile.section != null ? String(profile.section) : null,
  rollNumber: profile.roll_number != null ? Number(profile.roll_number) : null,
  school: profile.school != null ? String(profile.school) : null,
  sex: profile.sex != null ? String(profile.sex) : null,
  age: profile.age != null ? Number(profile.age) : null,
  stream: profile.stream != null ? String(profile.stream) : null,
  location: profile.location != null ? String(profile.location) : null,
  phone: profile.phone != null ? String(profile.phone) : null,
  programmeId: profile.programme_id != null ? String(profile.programme_id) : null,
  onboardingCompleted: Boolean(profile.onboarding_completed),
});

const mapCourse = (raw: RawCourse): Course => {
  const assessments = mergeAssessmentsWithSchema(
    raw.assessments.map((a) => ({
      component: a.component,
      weight: a.weight,
      score: a.score === null ? null : Number(a.score),
    })),
  );
  const { percentage, hasUngraded } = courseTotals(assessments);
  const published = publishedCourseProgress(assessments);

  return {
    id: raw.theme,
    code: raw.code,
    title: raw.title,
    instructor: raw.instructor?.trim() || getSubjectInstructor(raw.theme as CourseTheme),
    credits: raw.credits,
    semester: raw.semester ?? "Current Term",
    grade: letterGrade(percentage),
    percentage: percentage ?? published.partialPercentage,
    gradeDisplay: letterGrade(percentage),
    percentageDisplay: courseProgressLabel(assessments, percentage),
    isFullyGraded: !hasUngraded,
    status: "in-progress",
    assessments,
    insight: hasUngraded
      ? published.hasAnyGraded
        ? `${published.gradedCount} of ${published.totalCount} components published. Remaining marks will appear when your teacher posts them.`
        : "Some components are not graded yet. Check back after your teacher publishes marks."
      : "Keep up the steady work across all assessment components.",
    theme: raw.theme,
  };
};

export const fetchStudentAcademic = async (admissionId: number) => {
  const { data, error } = await supabaseRpc("get_student_academic_data", {
    p_admission_id: admissionId,
  });
  if (error) throw error;

  const payload = data as AcademicPayload;

  if (payload.student_found === false) {
    throw new Error("Student record not found.");
  }

  const streamKind = parseStream(payload.stream_kind);
  const gradesRevealed = payload.grades_revealed !== false;
  const courses = gradesRevealed ? (payload.courses ?? []).map(mapCourse) : [];
  const profile =
    payload.profile && typeof payload.profile === "object"
      ? profileFromPayload(payload.profile)
      : null;
  const gradedPercentages = courses
    .map((c) => (c.isFullyGraded ? c.percentage : null))
    .filter((p): p is number => p !== null);

  const coursesUnavailable = !gradesRevealed || courses.length === 0;
  const gradesWithheld = !gradesRevealed;

  const gpaPoints = gradedPercentages.map(percentageToGpaPoint);
  const semesterGpa =
    gpaPoints.length === 0
      ? null
      : gpaPoints.reduce((a, b) => a + b, 0) / gpaPoints.length;

  const withheldDisplay = GRADES_NOT_REVEALED;
  const gpaDisplay = gradesWithheld
    ? withheldDisplay
    : courses.length === 0
      ? COURSE_RESULTS_NOT_AVAILABLE
      : semesterGpa === null
        ? GRADE_NOT_AVAILABLE
        : semesterGpa.toFixed(2);

  return {
    streamKind,
    streamLabel: formatStreamLabel(streamKind),
    profile,
    courses,
    coursesUnavailable,
    gradesWithheld,
    gpa: semesterGpa,
    gpaDisplay,
    cgpaDisplay: gpaDisplay,
  };
};

export const fetchAdminStudents = async (): Promise<AdminStudent[]> => {
  const { data, error } = await supabaseRpc("admin_list_students");
  if (error) throw error;
  return (data ?? []).map((row: Record<string, unknown>) => ({
    admissionId: Number(row.admission_id),
    fullName: String(row.full_name ?? "Student"),
    section: normalizeSection(String(row.section ?? "")),
    stream: row.stream != null ? String(row.stream) : null,
    school: row.school ? String(row.school) : null,
    rollNumber: row.roll_number != null ? Number(row.roll_number) : null,
    phone: row.phone != null ? String(row.phone) : null,
    password: row.password != null ? String(row.password) : null,
    gradesRevealed: row.grades_revealed !== false && row.grades_revealed !== "false",
  }));
};

export const setStudentGradesRevealed = async (admissionId: number, revealed: boolean) => {
  const { error } = await supabaseRpc("admin_set_student_grades_revealed", {
    p_admission_id: admissionId,
    p_revealed: revealed,
  });
  if (error) throw error;
};

const mapSubjectRow = (row: Record<string, unknown>): SubjectSetting => ({
  theme: row.theme as CourseTheme,
  code: String(row.code ?? ""),
  title: String(row.title ?? ""),
  streamGroup: row.stream_group as SubjectSetting["streamGroup"],
  credits: Number(row.credits ?? 0),
  isEnabled: Boolean(row.is_enabled),
  instructor: String(row.instructor ?? "Faculty"),
  description: String(row.description ?? ""),
  focusAreas: Array.isArray(row.focus_areas)
    ? (row.focus_areas as string[]).map(String)
    : [],
  termLabel: String(row.term_label ?? "Current Term"),
  startedLabel: String(row.started_label ?? ""),
  scheduleNote: String(row.schedule_note ?? ""),
  semester: String(row.semester ?? "Current Term"),
});

export const fetchSubjectSettings = async (): Promise<SubjectSetting[]> => {
  const { data, error } = await supabaseRpc("admin_get_subject_settings");
  if (error) throw error;
  return (data ?? []).map((row: Record<string, unknown>) => mapSubjectRow(row));
};

export const updateSubjectDetails = async (subject: SubjectSetting) => {
  const { error } = await supabaseRpc("admin_update_subject", {
    p_theme: subject.theme,
    p_code: subject.code,
    p_title: subject.title,
    p_credits: subject.credits,
    p_instructor: subject.instructor,
    p_description: subject.description,
    p_focus_areas: subject.focusAreas,
    p_term_label: subject.termLabel,
    p_started_label: subject.startedLabel,
    p_schedule_note: subject.scheduleNote,
    p_semester: subject.semester,
  });
  if (error) throw error;
};

export const fetchCourseCatalog = async (streamKind: StreamKind): Promise<CourseCatalogMeta[]> => {
  const { data, error } = await supabaseRpc<CourseCatalogMeta[]>("get_course_catalog", {
    p_stream_kind: streamKind,
  });
  if (error) throw error;
  const list = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  return list.map((row) => ({
    theme: row.theme as CourseTheme,
    code: String(row.code ?? ""),
    title: String(row.title ?? ""),
    credits: Number(row.credits ?? 0),
    streamGroup: row.stream_group as CourseCatalogMeta["streamGroup"],
    instructor: String(row.instructor ?? "Faculty"),
    description: String(row.description ?? ""),
    focusAreas: Array.isArray(row.focus_areas)
      ? (row.focus_areas as string[]).map(String)
      : [],
    termLabel: String(row.term_label ?? "Current Term"),
    startedLabel: String(row.started_label ?? ""),
    scheduleNote: String(row.schedule_note ?? ""),
    semester: String(row.semester ?? "Current Term"),
  }));
};

export const setSubjectEnabled = async (theme: string, enabled: boolean) => {
  const { error } = await supabaseRpc("admin_set_subject_enabled", {
    p_theme: theme,
    p_enabled: enabled,
  });
  if (error) throw error;
};

export const fetchStudentGrades = async (
  admissionId: number,
  subjectTheme: string,
) => {
  const { data, error } = await supabaseRpc("admin_get_student_grades", {
    p_admission_id: admissionId,
    p_subject_theme: subjectTheme,
  });
  if (error) throw error;
  return mergeAssessmentsWithSchema(
    (data ?? []).map((row: Record<string, unknown>) => ({
      component: String(row.component),
      weight: Number(row.weight),
      score: row.score === null ? null : Number(row.score),
    })),
  );
};

export type GradeSaveActor = {
  changedBy: string;
  changedByName?: string;
  changedByRole: "teacher" | "admin" | "superadmin";
};

export const saveStudentGrade = async (
  admissionId: number,
  subjectTheme: string,
  component: string,
  score: number | null,
  actor?: GradeSaveActor,
) => {
  const { error } = await supabaseRpc("admin_save_student_grade", {
    p_admission_id: admissionId,
    p_subject_theme: subjectTheme,
    p_component: component,
    p_score: score,
    p_changed_by: actor?.changedBy ?? "system",
    p_changed_by_name: actor?.changedByName ?? null,
    p_changed_by_role: actor?.changedByRole ?? "admin",
  });
  if (error) throw error;
};

export const normalizeSection = (section: string): string => {
  const letter = section.trim().toUpperCase().replace(/[^A-C]/g, "").charAt(0);
  return letter === "A" || letter === "B" || letter === "C" ? letter : "—";
};

export const subjectsForStream = (
  subjects: SubjectSetting[],
  streamKind: StreamKind,
): SubjectSetting[] =>
  subjects.filter(
    (s) =>
      s.isEnabled &&
      (s.streamGroup === "shared" ||
        (streamKind === "natural" && s.streamGroup === "natural") ||
        (streamKind === "social" && s.streamGroup === "social")),
  );

export const groupStudentsBySection = (students: AdminStudent[]) => {
  const sections: Record<"A" | "B" | "C", AdminStudent[]> = { A: [], B: [], C: [] };
  for (const student of students) {
    const key = student.section as "A" | "B" | "C";
    if (key === "A" || key === "B" || key === "C") {
      sections[key].push(student);
    }
  }
  return sections;
};
