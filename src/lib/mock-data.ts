export type AssessmentRow = {
  component: string;
  weight: number; // out of 100
  score: number | null; // null = not graded (NG)
};

export type CourseTheme =
  | "english" | "math" | "physics" | "biology" | "chemistry"
  | "history" | "geography" | "economics" | "ict" | "agriculture";

export type Course = {
  id: string;
  code: string;
  title: string;
  instructor: string;
  credits: number;
  semester: string;
  grade: string;
  percentage: number;
  gradeDisplay?: string;
  percentageDisplay?: string;
  isFullyGraded?: boolean;
  status: "in-progress" | "completed";
  assessments: AssessmentRow[];
  insight: string;
  theme: CourseTheme;
};

export type Semester = {
  id: string;
  term: string;
  gpa: number;
  credits: number;
  status: "completed" | "current";
};

export type Student = {
  id: string;
  fullName: string;
  initials: string;
  email: string;
  program: string;
  level: string;
  matricNo: string;
  gpa: number;
  cgpa: number;
  totalCredits: number;
  creditsCompleted: number;
  deansList: boolean;
  enrolledSince: string;
  advisor: string;
  stream: "Natural Sciences" | "Social Sciences";
  courses: Course[];
  transcripts: Semester[];
};

const assessmentsTemplate = (base: number): AssessmentRow[] => [
  { component: "Class Work",         weight: 10, score: Math.min(10, base * 0.10 + 1) },
  { component: "Assignments",        weight: 15, score: Math.min(15, base * 0.15 + 1) },
  { component: "Group Projects",     weight: 10, score: Math.min(10, base * 0.10 + 0.5) },
  { component: "Quizzes",            weight: 10, score: Math.min(10, base * 0.10) },
  { component: "Lab / Practical",    weight: 10, score: Math.min(10, base * 0.10 + 0.5) },
  { component: "Mid-Semester Exam",  weight: 15, score: Math.min(15, base * 0.15) },
  { component: "Attendance",         weight: 5,  score: 5 },
  { component: "Final Examination",  weight: 25, score: Math.min(25, base * 0.25) },
];

export const MOCK_STUDENT: Student = {
  id: "stu_8829",
  fullName: "Adaeze N. Okonkwo",
  initials: "AO",
  email: "adaeze.okonkwo@academia.edu",
  program: "B.Sc. Computer Science",
  level: "400 Level",
  matricNo: "ACA/CS/2021/0884",
  gpa: 3.84,
  cgpa: 3.78,
  totalCredits: 144,
  creditsCompleted: 118,
  deansList: true,
  enrolledSince: "September 2021",
  advisor: "Prof. Daniel E. Adewale",
  stream: "Natural Sciences",
  courses: [
    {
      id: "eng-101",
      code: "ENG 101",
      title: "English Language",
      instructor: "Mrs. Grace Adeyemi",
      credits: 3,
      semester: "Fall 2025",
      grade: "A",
      percentage: 92,
      status: "in-progress",
      assessments: assessmentsTemplate(92),
      insight:
        "Outstanding comprehension and essay structure. Keep refining your formal register for the final paper.",
      theme: "english",
    },
    {
      id: "mth-101",
      code: "MTH 101",
      title: "Mathematics",
      instructor: "Mr. Samuel Okafor",
      credits: 4,
      semester: "Fall 2025",
      grade: "A",
      percentage: 90,
      status: "in-progress",
      assessments: assessmentsTemplate(90),
      insight:
        "Excellent quiz consistency. A polished final exam keeps you on track for an A.",
      theme: "math",
    },
    {
      id: "phy-101",
      code: "PHY 101",
      title: "Physics",
      instructor: "Dr. Halima Bello",
      credits: 3,
      semester: "Fall 2025",
      grade: "A-",
      percentage: 88,
      status: "in-progress",
      assessments: assessmentsTemplate(88),
      insight:
        "Strong grasp of mechanics. Reinforce electromagnetism before the practical assessment.",
      theme: "physics",
    },
    {
      id: "bio-101",
      code: "BIO 101",
      title: "Biology",
      instructor: "Mrs. Chinwe Obi",
      credits: 3,
      semester: "Fall 2025",
      grade: "B+",
      percentage: 85,
      status: "in-progress",
      assessments: assessmentsTemplate(85),
      insight:
        "Lab work is excellent — focus on genetics terminology to push into the A band.",
      theme: "biology",
    },
    {
      id: "chm-101",
      code: "CHM 101",
      title: "Chemistry",
      instructor: "Dr. Tunde Akinola",
      credits: 3,
      semester: "Fall 2025",
      grade: "B+",
      percentage: 84,
      status: "in-progress",
      assessments: assessmentsTemplate(84),
      insight:
        "Strong organic chemistry results. Keep practising stoichiometry problems weekly.",
      theme: "chemistry",
    },
    {
      id: "his-101",
      code: "HIS 101",
      title: "History",
      instructor: "Mr. Ibrahim Sule",
      credits: 2,
      semester: "Fall 2025",
      grade: "A-",
      percentage: 87,
      status: "in-progress",
      assessments: assessmentsTemplate(87),
      insight:
        "Source analysis is sharp. Add more comparative essays for the final term paper.",
      theme: "history",
    },
    {
      id: "geo-101",
      code: "GEO 101",
      title: "Geography",
      instructor: "Mrs. Lara Ojo",
      credits: 2,
      semester: "Fall 2025",
      grade: "A",
      percentage: 91,
      status: "in-progress",
      assessments: assessmentsTemplate(91),
      insight:
        "Map work and climatology scores are top tier. Keep up the fieldwork notes.",
      theme: "geography",
    },
    {
      id: "eco-101",
      code: "ECO 101",
      title: "Economics",
      instructor: "Mrs. Chiamaka Eze",
      credits: 2,
      semester: "Fall 2025",
      grade: "A",
      percentage: 93,
      status: "in-progress",
      assessments: assessmentsTemplate(93),
      insight:
        "Top of the cohort in microeconomics. Your case study was rated in the 95th percentile.",
      theme: "economics",
    },
    {
      id: "ict-101",
      code: "ICT 101",
      title: "Information & Communication Technology",
      instructor: "Mr. Daniel Adewale",
      credits: 3,
      semester: "Fall 2025",
      grade: "A",
      percentage: 94,
      status: "in-progress",
      assessments: assessmentsTemplate(94),
      insight:
        "Practical coding tasks are exceptional. Maintain momentum through the final project.",
      theme: "ict",
    },
    {
      id: "agr-101",
      code: "AGR 101",
      title: "Agriculture",
      instructor: "Mr. Emeka Nwosu",
      credits: 3,
      semester: "Fall 2025",
      grade: "A-",
      percentage: 86,
      status: "in-progress",
      assessments: assessmentsTemplate(86),
      insight:
        "Strong field practicals. Sharpen your crop rotation theory before the final exam.",
      theme: "agriculture",
    },
  ],
  transcripts: [
    { id: "s1", term: "Fall 2021",   gpa: 3.62, credits: 18, status: "completed" },
    { id: "s2", term: "Spring 2022", gpa: 3.71, credits: 18, status: "completed" },
    { id: "s3", term: "Fall 2022",   gpa: 3.80, credits: 19, status: "completed" },
    { id: "s4", term: "Spring 2023", gpa: 3.74, credits: 18, status: "completed" },
    { id: "s5", term: "Fall 2023",   gpa: 3.82, credits: 17, status: "completed" },
    { id: "s6", term: "Spring 2024", gpa: 3.86, credits: 19, status: "completed" },
    { id: "s7", term: "Fall 2024",   gpa: 3.79, credits: 18, status: "completed" },
    { id: "s8", term: "Fall 2025",   gpa: 3.84, credits: 16, status: "current" },
  ],
};

export const SUPPORT_CATEGORIES = [
  { id: "academic", label: "Academic Records", description: "Grades, transcripts, GPA, or course results on the portal." },
  { id: "technical", label: "Portal & Login", description: "Sign-in issues, errors, or problems using this website." },
] as const;

export const generateTicketId = () =>
  "AC-" + Math.floor(1000 + Math.random() * 9000);