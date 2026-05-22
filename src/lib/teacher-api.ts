import { supabaseRpc } from "@/lib/supabase";
import type { CourseTheme } from "@/lib/mock-data";

export type TeacherLoginResult = {
  teacherId: string;
  name: string;
  subjectTheme: CourseTheme;
  subjectTitle: string;
  courseCode: string;
  courseCodeVerified: boolean;
  onboardingCompleted: boolean;
};

export const loginTeacher = async (
  teacherId: string,
  password: string,
): Promise<TeacherLoginResult> => {
  const { data, error } = await supabaseRpc<Record<string, unknown>[]>("teacher_login", {
    p_teacher_id: teacherId.trim(),
    p_password: password,
  });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Invalid Teacher ID or password.");
  return {
    teacherId: String(row.teacher_id),
    name: String(row.name),
    subjectTheme: row.subject_theme as CourseTheme,
    subjectTitle: String(row.subject_title),
    courseCode: String(row.course_code),
    courseCodeVerified: Boolean(row.course_code_verified),
    onboardingCompleted: Boolean(row.onboarding_completed),
  };
};

export const verifyTeacherCourseCode = async (
  teacherId: string,
  courseCode: string,
): Promise<boolean> => {
  const { data, error } = await supabaseRpc<boolean>("teacher_verify_course_code", {
    p_teacher_id: teacherId,
    p_course_code: courseCode.trim(),
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
};

export type StudentRecommendationRow = {
  admissionId: number;
  fullName: string;
  section: string;
  recommendation: string;
};

export const fetchSectionRecommendations = async (
  subjectTheme: string,
  section: "A" | "B" | "C",
): Promise<StudentRecommendationRow[]> => {
  const { data, error } = await supabaseRpc<Record<string, unknown>[]>(
    "teacher_get_recommendations",
    { p_subject_theme: subjectTheme, p_section: section },
  );
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    admissionId: Number(row.admission_id),
    fullName: String(row.full_name ?? "Student"),
    section: String(row.section ?? ""),
    recommendation: String(row.recommendation ?? ""),
  }));
};

export const saveStudentRecommendation = async (
  admissionId: number,
  subjectTheme: string,
  recommendation: string,
  actor?: { id: string; name: string },
) => {
  const { error } = await supabaseRpc("teacher_save_recommendation", {
    p_admission_id: admissionId,
    p_subject_theme: subjectTheme,
    p_recommendation: recommendation,
    p_actor_id: actor?.id,
    p_actor_name: actor?.name,
    p_actor_role: "teacher",
  });
  if (error) throw new Error(error.message);
};

/** Confirms the signed-in teacher's password before editing submitted grades. */
export const verifyTeacherPassword = async (
  teacherId: string,
  password: string,
): Promise<boolean> => {
  try {
    await loginTeacher(teacherId, password);
    return true;
  } catch {
    return false;
  }
};
