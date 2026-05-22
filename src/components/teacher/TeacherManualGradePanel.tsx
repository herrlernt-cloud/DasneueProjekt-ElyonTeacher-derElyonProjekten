import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Eye, EyeOff, Loader2, Lock, Save, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GradeNotAvailableText } from "@/components/GradeNotAvailable";
import type { ThemeStyle } from "@/lib/course-themes";
import {
  fetchStudentGrades,
  saveStudentGrade,
  type AdminStudent,
} from "@/lib/academic-api";
import {
  componentPercent,
  courseTotals,
  formatScore,
  hasSubmittedGrades,
  isUngraded,
} from "@/lib/grades";
import { parseStream } from "@/lib/stream-courses";
import { verifyTeacherPassword } from "@/lib/teacher-api";
import type { TeacherSession } from "@/pages/TeacherGate";
import type { AssessmentRow } from "@/lib/mock-data";

type SectionKey = "A" | "B" | "C";

type Props = {
  teacher: TeacherSession;
  theme: ThemeStyle;
  students: AdminStudent[];
  section: SectionKey;
  mode: "add" | "edit";
};

type StudentGradeEntry = {
  student: AdminStudent;
  assessments: AssessmentRow[];
};

export const TeacherManualGradePanel = ({
  teacher,
  theme,
  students,
  section,
  mode,
}: Props) => {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [verifiedIds, setVerifiedIds] = useState<Set<number>>(() => new Set());
  const [passwordTarget, setPasswordTarget] = useState<AdminStudent | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(true);

  const subjectTheme = teacher.subjectTheme;
  const isEdit = mode === "edit";

  const sectionStudents = useMemo(
    () => students.filter((s) => s.section === section),
    [students, section],
  );

  const sectionGradeQueries = useQueries({
    queries: sectionStudents.map((s) => ({
      queryKey: ["teacher-grades", s.admissionId, subjectTheme],
      queryFn: () => fetchStudentGrades(s.admissionId, subjectTheme),
      enabled: Boolean(subjectTheme) && (isEdit || s.admissionId === selectedId),
      staleTime: 30_000,
    })),
  });

  const gradesByStudentId = useMemo(() => {
    const map = new Map<number, AssessmentRow[]>();
    sectionStudents.forEach((s, i) => {
      const data = sectionGradeQueries[i]?.data;
      if (data) map.set(s.admissionId, data);
    });
    return map;
  }, [sectionStudents, sectionGradeQueries]);

  const listEntries = useMemo((): StudentGradeEntry[] => {
    const entries = sectionStudents.map((student) => ({
      student,
      assessments: gradesByStudentId.get(student.admissionId) ?? [],
    }));
    if (!isEdit) return entries;
    return entries.filter((e) => hasSubmittedGrades(e.assessments));
  }, [sectionStudents, gradesByStudentId, isEdit]);

  const listLoading =
    isEdit && sectionGradeQueries.some((q) => q.isLoading || q.isFetching);

  const selectedStudent =
    sectionStudents.find((s) => s.admissionId === selectedId) ?? null;
  const isVerified = selectedId !== null && verifiedIds.has(selectedId);

  useEffect(() => {
    setVerifiedIds(new Set());
    setSelectedId(null);
    setPasswordTarget(null);
    setPasswordInput("");
    setPasswordError(null);
    setListExpanded(true);
  }, [section, mode]);

  useEffect(() => {
    if (listEntries.length === 0) {
      setSelectedId(null);
      return;
    }
    if (
      selectedId === null ||
      !listEntries.some((e) => e.student.admissionId === selectedId)
    ) {
      setSelectedId(listEntries[0].student.admissionId);
    }
  }, [listEntries, selectedId]);

  useEffect(() => {
    if (selectedId !== null && !isEdit) setListExpanded(false);
  }, [selectedId, isEdit]);

  const gradesQuery = useQuery({
    queryKey: ["teacher-grades", selectedId, subjectTheme],
    queryFn: () => fetchStudentGrades(selectedId!, subjectTheme),
    enabled: selectedId !== null && Boolean(subjectTheme),
  });

  useEffect(() => {
    if (!gradesQuery.data) return;
    const next: Record<string, string> = {};
    for (const row of gradesQuery.data) {
      next[row.component] = isUngraded(row.score) ? "" : String(row.score);
    }
    setDraftScores(next);
  }, [gradesQuery.data, selectedId]);

  const passwordMutation = useMutation({
    mutationFn: async () => {
      if (!passwordTarget) return false;
      return verifyTeacherPassword(teacher.teacherId, passwordInput);
    },
    onSuccess: (ok) => {
      if (!passwordTarget) return;
      if (!ok) {
        setPasswordError("Incorrect teacher password. Try again.");
        return;
      }
      setVerifiedIds((prev) => new Set(prev).add(passwordTarget.admissionId));
      setSelectedId(passwordTarget.admissionId);
      setListExpanded(false);
      setPasswordTarget(null);
      setPasswordInput("");
      setPasswordError(null);
      toast.success(`Verified — you may edit ${passwordTarget.fullName}'s grades`);
    },
    onError: (err: Error) => setPasswordError(err.message || "Verification failed"),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (selectedId === null || !subjectTheme) return;
      for (const row of gradesQuery.data ?? []) {
        const raw = draftScores[row.component]?.trim();
        const score = raw === "" || raw === undefined ? null : Number(raw);
        if (raw !== "" && Number.isNaN(score)) {
          throw new Error(`Invalid score for ${row.component}`);
        }
        if (score !== null && (score < 0 || score > row.weight)) {
          throw new Error(`${row.component} must be between 0 and ${row.weight}`);
        }
        await saveStudentGrade(selectedId, subjectTheme, row.component, score, {
          changedBy: teacher.teacherId,
          changedByName: teacher.name,
          changedByRole: "teacher",
        });
      }
    },
    onSuccess: () => {
      toast.success("Grades saved");
      queryClient.invalidateQueries({ queryKey: ["teacher-grades"] });
      queryClient.invalidateQueries({ queryKey: ["student-academic"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-grade-activity"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-portal-activity"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin-stats"] });
      if (selectedId !== null) {
        queryClient.invalidateQueries({ queryKey: ["student-academic", selectedId] });
      }
    },
    onError: (err: Error) => toast.error(err.message || "Could not save grades"),
  });

  const previewAssessments = (gradesQuery.data ?? []).map((row) => ({
    component: row.component,
    weight: row.weight,
    score:
      draftScores[row.component] === "" || draftScores[row.component] === undefined
        ? null
        : Number(draftScores[row.component]),
  }));
  const preview = courseTotals(previewAssessments);

  const requestStudent = (entry: StudentGradeEntry) => {
    if (!isEdit) {
      setSelectedId(entry.student.admissionId);
      setListExpanded(false);
      return;
    }
    if (verifiedIds.has(entry.student.admissionId)) {
      setSelectedId(entry.student.admissionId);
      setListExpanded(false);
      return;
    }
    setSelectedId(entry.student.admissionId);
    setListExpanded(true);
    setPasswordTarget(entry.student);
    setPasswordInput("");
    setPasswordError(null);
  };

  const showCollapsedList =
    !listExpanded && selectedStudent !== null && (!isEdit || isVerified);

  const gradedComponents = (assessments: AssessmentRow[]) =>
    assessments.filter((r) => !isUngraded(r.score));

  return (
    <div className="space-y-6">
      <div>
        <div
          className={`text-[11px] uppercase tracking-[0.22em] ${theme.iconColor} font-medium`}
        >
          {mode === "add" ? "Add grade" : "Edit grade"}
        </div>
        <h2 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#14532d]">
          Manual grading
        </h2>
        <p className="mt-1 text-sm text-[#14532d]/60">
          Section {section} · {teacher.subjectTitle} —{" "}
          {isEdit
            ? "only students with submitted grades are listed. Confirm your teacher password before editing each student."
            : "select a student from the list, then enter component scores."}
        </p>
      </div>

      {sectionStudents.length === 0 ? (
        <p className="text-center text-[#14532d]/50 py-12 text-sm">
          No students in Section {section}.
        </p>
      ) : listLoading && isEdit ? (
        <div className="flex items-center justify-center gap-2 text-[#14532d]/50 py-12 text-sm">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading submitted grades…
        </div>
      ) : isEdit && listEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#14532d]/20 bg-[#f8faf9] p-12 text-center text-sm text-[#14532d]/50">
          No submitted grades in Section {section} yet. Use Add Grade to enter marks first.
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-6",
            listExpanded ? "lg:grid-cols-[min(100%,320px)_1fr]" : "grid-cols-1",
          )}
        >
          {showCollapsedList ? (
            <button
              type="button"
              onClick={() => setListExpanded(true)}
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
                    {selectedStudent.fullName}
                  </div>
                  <div className="text-[11px] text-[#414940]">
                    ID {selectedStudent.admissionId} · Section {section}
                  </div>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#006e09]">
                Change
                <ChevronDown className="h-4 w-4" />
              </span>
            </button>
          ) : (
          <div className="rounded-2xl border border-[#14532d]/12 bg-[#f8faf9] overflow-hidden max-h-[min(70vh,640px)] overflow-y-auto min-w-0">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[#14532d]/10 bg-white/80 px-4 py-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-[#14532d]/45">
                  Section {section}
                </div>
                <div className="text-xs font-semibold text-[#14532d]">
                  {isEdit
                    ? `${listEntries.length} with submitted grades`
                    : `${listEntries.length} students`}
                </div>
              </div>
              {selectedStudent && (!isEdit || isVerified) && (
                <button
                  type="button"
                  onClick={() => setListExpanded(false)}
                  className="shrink-0 text-xs font-medium text-[#006e09] hover:underline"
                >
                  Collapse
                </button>
              )}
            </div>
            {listEntries.map(({ student, assessments }) => {
              const graded = gradedComponents(assessments);
              const totals = courseTotals(assessments);
              return (
                <button
                  key={student.admissionId}
                  type="button"
                  onClick={() => requestStudent({ student, assessments })}
                  className={`w-full text-left px-4 py-3 border-b border-[#14532d]/8 transition-colors ${
                    selectedId === student.admissionId
                      ? "bg-emerald-50 border-l-4 border-l-emerald-500"
                      : "hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm truncate">{student.fullName}</div>
                      <div className="text-[11px] text-[#14532d]/50">ID {student.admissionId}</div>
                    </div>
                    {isEdit && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                          verifiedIds.has(student.admissionId)
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-[#14532d]/8 text-[#14532d]/55"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {verifiedIds.has(student.admissionId) ? "Unlocked" : "Locked"}
                      </span>
                    )}
                  </div>
                  {isEdit && graded.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {graded.map((row) => (
                        <span
                          key={row.component}
                          className="inline-flex items-center rounded-md bg-white border border-[#14532d]/10 px-1.5 py-0.5 text-[10px] text-[#14532d]/75"
                          title={`${row.component}: ${formatScore(row.score, row.weight)}`}
                        >
                          <span className="font-medium text-[#14532d]/90 mr-0.5">
                            {row.component}
                          </span>
                          {formatScore(row.score, row.weight)}
                        </span>
                      ))}
                    </div>
                  )}
                  {isEdit && !totals.hasUngraded && (
                    <div className="mt-1.5 text-[10px] font-semibold tabular-nums text-emerald-700">
                      Total {totals.totalScore.toFixed(1)} / {totals.totalWeight}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          )}

          {selectedStudent ? (
            <div
              className={`rounded-3xl border border-[#14532d]/12 bg-white p-5 md:p-6 shadow-sm min-w-0 ${theme.cardBg}`}
            >
              <div
                className={`h-1 w-full rounded-full bg-gradient-to-r ${theme.gradient} mb-6 opacity-90`}
              />

              {isEdit && !isVerified ? (
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-8 text-center space-y-3">
                  <Lock className="h-8 w-8 mx-auto text-amber-700/70" />
                  <p className="text-sm text-[#14532d]/70 max-w-sm mx-auto">
                    Select <span className="font-semibold">{selectedStudent.fullName}</span> and
                    enter your teacher password to unlock editing.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl border-[#14532d]/20"
                    onClick={() =>
                      requestStudent({
                        student: selectedStudent,
                        assessments: gradesByStudentId.get(selectedStudent.admissionId) ?? [],
                      })
                    }
                  >
                    <Lock className="h-4 w-4 mr-2" />
                    Verify password
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                      <div className="font-display text-lg font-semibold text-[#14532d]">
                        {selectedStudent.fullName}
                      </div>
                      <div className="text-sm text-[#14532d]/60">
                        Section {section} ·{" "}
                        {parseStream(selectedStudent.stream) === "natural"
                          ? "Natural"
                          : "Social"}{" "}
                        stream
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#14532d]/50">
                        Course total
                      </div>
                      <div className="font-display text-2xl md:text-3xl font-bold tabular-nums text-[#14532d]">
                        {preview.hasUngraded ? (
                          <GradeNotAvailableText theme={theme} className="text-2xl" />
                        ) : (
                          `${preview.totalScore.toFixed(1)} / ${preview.totalWeight}`
                        )}
                      </div>
                    </div>
                  </div>

                  {gradesQuery.isLoading ? (
                    <div className="flex items-center gap-2 text-[#14532d]/50 text-sm py-8">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading grades…
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#14532d]/10">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-[#14532d]/10 hover:bg-transparent bg-[#f8faf9]/80">
                            <TableHead className="text-[#14532d]/55 text-xs">Component</TableHead>
                            <TableHead className="text-[#14532d]/55 text-xs text-right">
                              Weight
                            </TableHead>
                            <TableHead className="text-[#14532d]/55 text-xs text-right">
                              Score
                            </TableHead>
                            <TableHead className="text-[#14532d]/55 text-xs text-right">%</TableHead>
                            <TableHead className="text-[#14532d]/55 text-xs text-right">Pts</TableHead>
                            <TableHead className="text-[#14532d]/55 text-xs">
                              {isEdit ? "Edit grade" : "Enter grade"}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(gradesQuery.data ?? []).map((row) => {
                            const raw = draftScores[row.component];
                            const score =
                              raw === "" || raw === undefined ? null : Number(raw);
                            const ungraded = score === null || Number.isNaN(score);
                            const inputsDisabled = isEdit && !isVerified;
                            return (
                              <TableRow
                                key={row.component}
                                className="border-[#14532d]/5 hover:bg-[#f8faf9]/50"
                              >
                                <TableCell className="font-medium text-sm text-[#14532d]">
                                  {row.component}
                                </TableCell>
                                <TableCell className="text-right text-[#14532d]/70 text-sm">
                                  {row.weight}%
                                </TableCell>
                                <TableCell className="text-right tabular-nums text-sm">
                                  {ungraded ? (
                                    <GradeNotAvailableText theme={theme} className="text-sm" />
                                  ) : (
                                    <span className="text-[#14532d]">
                                      {formatScore(score, row.weight)}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right tabular-nums text-sm">
                                  {ungraded ? (
                                    <GradeNotAvailableText theme={theme} className="text-sm" />
                                  ) : (
                                    <span className={theme.iconColor}>
                                      {componentPercent(score, row.weight)}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right tabular-nums text-sm text-[#14532d]/80">
                                  {ungraded ? (
                                    <GradeNotAvailableText theme={theme} className="text-sm" />
                                  ) : (
                                    `${score!.toFixed(1)} pts`
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    min={0}
                                    max={row.weight}
                                    step={0.1}
                                    placeholder="NG"
                                    disabled={inputsDisabled}
                                    value={draftScores[row.component] ?? ""}
                                    onChange={(e) =>
                                      setDraftScores((prev) => ({
                                        ...prev,
                                        [row.component]: e.target.value,
                                      }))
                                    }
                                    className="h-9 w-full max-w-[7rem] rounded-lg border-[#14532d]/15 bg-white text-[#14532d] text-sm disabled:opacity-50"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  <div className="mt-6 flex justify-end">
                    <Button
                      onClick={() => saveMutation.mutate()}
                      disabled={
                        saveMutation.isPending ||
                        !gradesQuery.data ||
                        (isEdit && !isVerified)
                      }
                      className={`rounded-xl bg-gradient-to-r ${theme.gradient} text-white font-semibold hover:opacity-90 border-0 shadow-md`}
                    >
                      {saveMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save grades
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#14532d]/20 bg-[#f8faf9] p-12 text-center text-sm text-[#14532d]/50">
              Select a student from the list to enter grades.
            </div>
          )}
        </div>
      )}

      <Dialog
        open={passwordTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPasswordTarget(null);
            setPasswordInput("");
            setPasswordError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md rounded-2xl border-[#14532d]/12">
          <DialogHeader>
            <DialogTitle className="font-display text-[#14532d] flex items-center gap-2">
              <Lock className="h-5 w-5 text-emerald-600" />
              Confirm teacher password
            </DialogTitle>
            <DialogDescription className="text-[#14532d]/60">
              {passwordTarget ? (
                <>
                  Enter your teacher password to edit{" "}
                  <span className="font-medium text-[#14532d]">{passwordTarget.fullName}</span>
                  &apos;s {teacher.subjectTitle} grades (ID {passwordTarget.admissionId}).
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="teacher-edit-password" className="text-[#14532d]/80">
              Teacher password
            </Label>
            <div className="relative">
              <Input
                id="teacher-edit-password"
                type={showPassword ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError(null);
                }}
                placeholder="••••••••"
                autoComplete="current-password"
                className="pr-10 h-11 rounded-xl border-[#14532d]/15"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && passwordInput) passwordMutation.mutate();
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#14532d]/40 hover:text-[#14532d]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {passwordError && (
              <p className="text-sm text-red-600" role="alert">
                {passwordError}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => setPasswordTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!passwordInput || passwordMutation.isPending}
              onClick={() => passwordMutation.mutate()}
              className={`rounded-xl bg-gradient-to-r ${theme.gradient} text-white border-0`}
            >
              {passwordMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Verify &amp; edit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
