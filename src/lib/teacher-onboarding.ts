import { supabaseRpc } from "@/lib/supabase";

export const confirmTeacherCourseCode = async (
  teacherId: string,
  courseCode: string,
): Promise<boolean> => {
  const { data, error } = await supabaseRpc<boolean>("teacher_confirm_course_code", {
    p_teacher_id: teacherId,
    p_course_code: courseCode.trim(),
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
};

export const completeTeacherOnboarding = async (teacherId: string): Promise<void> => {
  const { error } = await supabaseRpc<boolean>("complete_teacher_onboarding", {
    p_teacher_id: teacherId,
  });
  if (error) throw new Error(error.message);
};
