const KEY = "academia.session";

export type StudentRecord = {
  admissionId: number;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  section: string | null;
  rollNumber: number | null;
  school: string | null;
  sex: string | null;
  age: number | null;
  stream: string | null;
  location: string | null;
  phone: string | null;
  programmeId: string | null;
  onboardingCompleted: boolean;
};

export type Session = {
  admissionId: number;
  fullName: string;
  loggedInAt: number;
  student: StudentRecord;
};

export const studentInitials = (fullName: string): string => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getSession = (): Session | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    return parsed?.admissionId != null ? parsed : null;
  } catch {
    return null;
  }
};

export const signIn = (student: StudentRecord): Session => {
  const s: Session = {
    admissionId: student.admissionId,
    fullName: student.fullName,
    loggedInAt: Date.now(),
    student,
  };
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
};

export const signOut = () => {
  localStorage.removeItem(KEY);
};
