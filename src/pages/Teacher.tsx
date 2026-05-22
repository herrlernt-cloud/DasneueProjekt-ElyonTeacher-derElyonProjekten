import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  ClipboardPlus,
  ClipboardPen,
  LifeBuoy,
  LogOut,
  Loader2,
  MessageSquareText,
  Save,
  Users,
} from "lucide-react";
import { TEACHER_SUPPORT_PHONE } from "@/lib/teacher-support";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import logo from "@/assets/elyongraded-logo.png";
import { TEACHER_KEY, getTeacherSession, type TeacherSession } from "./TeacherGate";
import { fetchAdminStudents, groupStudentsBySection } from "@/lib/academic-api";
import {
  fetchSectionRecommendations,
  saveStudentRecommendation,
  type StudentRecommendationRow,
} from "@/lib/teacher-api";
import { COURSE_THEMES } from "@/lib/course-themes";
import { routes } from "@/lib/routes";
import { TeacherManualGradePanel } from "@/components/teacher/TeacherManualGradePanel";
import { TeacherPortalCard } from "@/components/teacher/TeacherPortalCard";
import { TeacherWelcomeDialog } from "@/components/teacher/TeacherWelcomeDialog";
import { completeTeacherOnboarding } from "@/lib/teacher-onboarding";

type SectionKey = "A" | "B" | "C";
type TeacherView = "sections" | "actions" | "add-grade" | "edit-grade" | "recommendations";

const SECTIONS: SectionKey[] = ["A", "B", "C"];

const fade = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
};

const Teacher = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [teacher, setTeacher] = useState<TeacherSession | null>(null);
  const [view, setView] = useState<TeacherView>("sections");
  const [section, setSection] = useState<SectionKey | null>(null);
  const [draftRecommendations, setDraftRecommendations] = useState<Record<number, string>>({});
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [recommendationListExpanded, setRecommendationListExpanded] = useState(true);
  const [showWelcome, setShowWelcome] = useState(
    () => getTeacherSession()?.onboardingCompleted === false,
  );

  useEffect(() => {
    setShowWelcome(teacher?.onboardingCompleted === false);
  }, [teacher?.onboardingCompleted]);

  useEffect(() => {
    const session = getTeacherSession();
    if (!session) navigate(routes.login, { replace: true });
    else setTeacher(session);
  }, [navigate]);

  const studentsQuery = useQuery({
    queryKey: ["teacher-students"],
    queryFn: fetchAdminStudents,
    enabled: Boolean(teacher),
  });

  const students = studentsQuery.data ?? [];
  const sectionGroups = useMemo(() => groupStudentsBySection(students), [students]);

  const theme = teacher ? COURSE_THEMES[teacher.subjectTheme] : null;
  const ThemeIcon = theme?.Icon;

  const recommendationsQuery = useQuery({
    queryKey: ["teacher-recommendations", section, teacher?.subjectTheme],
    queryFn: () =>
      teacher && section
        ? fetchSectionRecommendations(teacher.subjectTheme, section)
        : Promise.resolve([]),
    enabled: Boolean(teacher && section && view === "recommendations"),
  });

  const recommendationRows = recommendationsQuery.data ?? [];

  const selectedRecommendationStudent = useMemo(
    () => recommendationRows.find((r) => r.admissionId === selectedStudentId) ?? null,
    [recommendationRows, selectedStudentId],
  );

  useEffect(() => {
    if (!recommendationsQuery.data) return;
    const rows = recommendationsQuery.data;
    const next: Record<number, string> = {};
    for (const row of rows) {
      next[row.admissionId] = row.recommendation;
    }
    setDraftRecommendations(next);

    const ids = rows.map((r) => r.admissionId);
    setSelectedStudentId((current) => {
      if (ids.length === 0) return null;
      if (current !== null && ids.includes(current)) return current;
      return ids[0];
    });
  }, [recommendationsQuery.data]);

  useEffect(() => {
    if (view === "recommendations") setRecommendationListExpanded(true);
  }, [view, section]);

  useEffect(() => {
    if (view === "recommendations" && selectedStudentId !== null) {
      setRecommendationListExpanded(false);
    }
  }, [selectedStudentId, view]);

  useEffect(() => {
    if (selectedStudentId === null) setRecommendationListExpanded(true);
  }, [selectedStudentId]);

  const selectRecommendationStudent = (admissionId: number) => {
    setSelectedStudentId(admissionId);
    setRecommendationListExpanded(false);
  };

  const saveRecommendationMutation = useMutation({
    mutationFn: async () => {
      if (!teacher || selectedStudentId === null) return;
      await saveStudentRecommendation(
        selectedStudentId,
        teacher.subjectTheme,
        draftRecommendations[selectedStudentId] ?? "",
        { id: teacher.teacherId, name: teacher.name },
      );
    },
    onSuccess: () => {
      toast.success("Recommendation saved");
      queryClient.invalidateQueries({ queryKey: ["teacher-recommendations"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-portal-activity"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-stats"] });
    },
    onError: (err: Error) => toast.error(err.message || "Could not save recommendation"),
  });

  const signOut = () => {
    sessionStorage.removeItem(TEACHER_KEY);
    sessionStorage.removeItem("academia.teacher.pending");
    navigate(routes.login, { replace: true });
  };

  if (!teacher || !theme) return null;

  const goBack = () => {
    if (view === "add-grade" || view === "edit-grade" || view === "recommendations") {
      setView("actions");
      setSelectedStudentId(null);
      setRecommendationListExpanded(true);
    } else if (view === "actions") {
      setView("sections");
      setSection(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#00360e]">
      <header
        className={`relative overflow-hidden border-b border-[#14532d]/10 ${theme.heroGradient} text-white`}
      >
        <div className="absolute inset-0 bg-[#14532d]/20 mix-blend-multiply" />
        <div className="relative container max-w-5xl px-4 py-6 md:py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={logo}
                alt="ElyonGraded"
                className="h-11 w-auto rounded-lg bg-white/95 p-1 shadow-md"
              />
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-white/70">
                  Teacher Portal
                </p>
                <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                  Welcome, {teacher.name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/85">
                  {ThemeIcon && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5">
                      <ThemeIcon className="h-3.5 w-3.5" />
                      {teacher.subjectTitle}
                    </span>
                  )}
                  <span className="font-mono text-xs bg-white/10 px-2 py-0.5 rounded-md">
                    {teacher.courseCode}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={routes.help}
                state={{ from: "dashboard" }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-sm transition-colors hover:bg-white/20"
              >
                <LifeBuoy className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Support</span>
                <span className="font-mono text-xs tabular-nums">{TEACHER_SUPPORT_PHONE}</span>
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-sm hover:bg-white/20 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl px-4 py-8 md:py-10">
        {(view !== "sections" || section) && (
          <button
            type="button"
            onClick={goBack}
            className="mb-6 inline-flex items-center gap-2 text-sm text-[#414940] transition-colors hover:text-[#00360e]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        )}

        <AnimatePresence mode="wait">
          {view === "sections" && (
            <motion.div key="sections" {...fade}>
              <TeacherPortalCard contentClassName="space-y-8 p-6 md:p-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#00360e]">Choose a section</h2>
                  <p className="mt-1 text-sm text-[#414940]">
                    Select the class section you are teaching today.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  {SECTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setSection(sec);
                        setView("actions");
                      }}
                      className={`group tg-gradient-field flex-1 rounded-2xl border-2 p-5 text-left transition-all hover:shadow-md ${
                        section === sec
                          ? "border-[#37693b] shadow-md"
                          : "border-[#1b4d22]/20 hover:border-[#8efb7c]/50"
                      }`}
                    >
                      <div className="mb-4 h-1.5 w-full rounded-full bg-gradient-to-r from-[#00360e] to-[#8efb7c] opacity-80 group-hover:opacity-100" />
                      <div className="text-[10px] uppercase tracking-[0.2em] text-[#72796f]">
                        Section
                      </div>
                      <div className="mt-1 font-display text-3xl font-bold text-[#00360e]">{sec}</div>
                      <div className="mt-1 text-xs text-[#414940]">
                        {sectionGroups[sec].length} students
                      </div>
                    </button>
                  ))}
                </div>
              </TeacherPortalCard>
            </motion.div>
          )}

          {view === "actions" && section && (
            <motion.div key="actions" {...fade}>
              <TeacherPortalCard contentClassName="space-y-8 p-6 md:p-8">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#00360e]">Section {section}</h2>
                  <p className="mt-1 text-sm text-[#414940]">
                    What would you like to do with this class?
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                <ActionCard
                  title="Add Grade"
                  description="Select a student from the list and enter all component scores."
                  icon={ClipboardPlus}
                  accent="from-[#14532d] to-emerald-600"
                  onClick={() => setView("add-grade")}
                />
                <ActionCard
                  title="Edit Grade"
                  description="View submitted grades per assessment. Confirm your teacher password before editing each student."
                  icon={ClipboardPen}
                  accent="from-emerald-600 to-emerald-400"
                  onClick={() => setView("edit-grade")}
                />
                <ActionCard
                  title="Write Recommendation"
                  description="Compose or edit recommendation letters for your students."
                  icon={MessageSquareText}
                  accent="from-[#166534] to-[#14532d]"
                  onClick={() => {
                    setSelectedStudentId(null);
                    setRecommendationListExpanded(true);
                    setView("recommendations");
                  }}
                />
                </div>
              </TeacherPortalCard>
            </motion.div>
          )}

          {(view === "add-grade" || view === "edit-grade") && section && (
            <motion.div key={view} {...fade}>
              <TeacherPortalCard contentClassName="p-4 md:p-6">
              <TeacherManualGradePanel
                teacher={teacher}
                theme={theme}
                students={students}
                section={section}
                mode={view === "add-grade" ? "add" : "edit"}
              />
              </TeacherPortalCard>
            </motion.div>
          )}

          {view === "recommendations" && section && (
            <motion.div key="recommendations" {...fade}>
              <TeacherPortalCard contentClassName="space-y-6 p-6 md:p-8">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#00360e]">Write recommendation</h2>
                <p className="mt-1 text-sm text-[#414940]">
                  Section {section} · Select a student and write their recommendation.
                </p>
              </div>

              {recommendationsQuery.isLoading ? (
                <div className="flex items-center gap-2 text-[#14532d]/50 py-12">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading students…
                </div>
              ) : (
                <div
                  className={cn(
                    "grid gap-6",
                    recommendationListExpanded
                      ? "lg:grid-cols-[min(100%,280px)_1fr]"
                      : "grid-cols-1",
                  )}
                >
                  {!recommendationListExpanded && selectedRecommendationStudent ? (
                    <button
                      type="button"
                      onClick={() => setRecommendationListExpanded(true)}
                      className="tg-gradient-field flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1b4d22]/20 px-4 py-3 text-left shadow-sm transition-colors hover:border-[#37693b]/35"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#8efb7c]/30 bg-white text-[#006e09]">
                          <Users className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-[0.16em] text-[#72796f]">
                            Selected student
                          </div>
                          <div className="truncate font-semibold text-[#00360e]">
                            {selectedRecommendationStudent.fullName}
                          </div>
                          <div className="text-[11px] text-[#414940]">
                            ID {selectedRecommendationStudent.admissionId}
                            {section ? ` · Section ${section}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#006e09]">
                        Change
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>
                  ) : (
                    <div className="tg-gradient-field max-h-[min(70vh,420px)] min-w-0 overflow-hidden overflow-y-auto rounded-2xl border border-[#1b4d22]/20">
                      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[#1b4d22]/15 bg-white/80 px-4 py-3">
                        <div className="text-xs font-semibold text-[#00360e]">
                          {recommendationRows.length} students
                        </div>
                        {selectedRecommendationStudent && (
                          <button
                            type="button"
                            onClick={() => setRecommendationListExpanded(false)}
                            className="shrink-0 text-xs font-medium text-[#006e09] hover:underline"
                          >
                            Collapse
                          </button>
                        )}
                      </div>
                      {recommendationRows.map((row) => (
                        <button
                          key={row.admissionId}
                          type="button"
                          onClick={() => selectRecommendationStudent(row.admissionId)}
                          className={`w-full border-b border-[#1b4d22]/10 px-4 py-3 text-left transition-colors ${
                            selectedStudentId === row.admissionId
                              ? "border-l-4 border-l-[#37693b] bg-[#e8f5e9]/80"
                              : "hover:bg-white"
                          }`}
                        >
                          <div className="truncate text-sm font-medium text-[#00360e]">
                            {row.fullName}
                          </div>
                          <div className="text-[11px] text-[#414940]">ID {row.admissionId}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedRecommendationStudent ? (
                    <RecommendationEditor
                      student={selectedRecommendationStudent}
                      value={draftRecommendations[selectedRecommendationStudent.admissionId] ?? ""}
                      onChange={(v) =>
                        setDraftRecommendations((prev) => ({
                          ...prev,
                          [selectedRecommendationStudent.admissionId]: v,
                        }))
                      }
                      onSave={() => saveRecommendationMutation.mutate()}
                      saving={saveRecommendationMutation.isPending}
                    />
                  ) : (
                    <div className="tg-gradient-field rounded-2xl border border-dashed border-[#1b4d22]/25 p-12 text-center text-sm text-[#72796f]">
                      {recommendationRows.length === 0
                        ? "No students in this section."
                        : "Select a student from the list."}
                    </div>
                  )}
                </div>
              )}
              </TeacherPortalCard>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <TeacherWelcomeDialog
        open={showWelcome}
        teacher={teacher}
        onClose={async () => {
          setShowWelcome(false);
          if (teacher.onboardingCompleted) return;
          try {
            await completeTeacherOnboarding(teacher.teacherId);
            const next = { ...teacher, onboardingCompleted: true };
            sessionStorage.setItem(TEACHER_KEY, JSON.stringify(next));
            setTeacher(next);
          } catch {
            /* dialog stays dismissed; will retry next visit if needed */
          }
        }}
      />
    </div>
  );
};

function ActionCard({
  title,
  description,
  icon: Icon,
  accent,
  onClick,
}: {
  title: string;
  description: string;
  icon: typeof ClipboardPen;
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tg-gradient-field group rounded-2xl border border-[#1b4d22]/20 p-5 text-left shadow-sm transition-all hover:border-[#37693b]/35 hover:shadow-md"
    >
      <div className={`mb-4 h-1 w-full rounded-full bg-gradient-to-r ${accent}`} />
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl border border-[#8efb7c]/25 bg-white text-[#006e09] transition-colors group-hover:bg-[#e8f5e9]">
        <Icon className="h-5 w-5" />
      </div>
      <div className="font-display text-lg font-bold text-[#00360e]">{title}</div>
      <p className="mt-1 text-xs leading-relaxed text-[#414940]">{description}</p>
    </button>
  );
}

function RecommendationEditor({
  student,
  value,
  onChange,
  onSave,
  saving,
}: {
  student: StudentRecommendationRow;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <div className="tg-gradient-field space-y-4 rounded-2xl border border-[#1b4d22]/20 p-5 shadow-sm md:p-6">
      <div>
        <h3 className="font-display text-lg font-bold">{student.fullName}</h3>
        <p className="text-xs text-[#14532d]/50">Admission ID {student.admissionId}</p>
      </div>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={12}
        placeholder="Write your recommendation for this student…"
        className="resize-y min-h-[200px] rounded-xl border-[#14532d]/15 bg-[#f8faf9] text-[#14532d]"
      />
      <div className="flex justify-end">
        <Button
          onClick={onSave}
          disabled={saving}
          className="rounded-xl bg-[#14532d] hover:bg-[#166534] text-white"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save recommendation
        </Button>
      </div>
    </div>
  );
}

export default Teacher;
