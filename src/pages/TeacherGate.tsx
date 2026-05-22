import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, type NavigateFunction } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { TeacherGateBrandIntro } from "@/components/teacher/TeacherGateBrandIntro";
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  LifeBuoy,
  Loader2,
  Lock,
} from "lucide-react";
import logo from "@/assets/elyongraded-logo.png";
import { toast } from "sonner";
import { loginTeacher } from "@/lib/teacher-api";
import { confirmTeacherCourseCode } from "@/lib/teacher-onboarding";
import type { CourseTheme } from "@/lib/mock-data";
import { mainAppHref, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const TEACHER_KEY = "academia.teacher.session";
const PENDING_KEY = "academia.teacher.pending";

export type TeacherSession = {
  teacherId: string;
  name: string;
  subjectTheme: CourseTheme;
  subjectTitle: string;
  courseCode: string;
  courseVerified: boolean;
  onboardingCompleted: boolean;
  loggedInAt: number;
};

type PendingTeacher = Omit<TeacherSession, "courseVerified" | "loggedInAt">;

export const getTeacherSession = (): TeacherSession | null => {
  try {
    const raw = sessionStorage.getItem(TEACHER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TeacherSession;
    return parsed?.courseVerified ? parsed : null;
  } catch {
    return null;
  }
};

const openTeacherSession = (
  pending: PendingTeacher,
  onboardingCompleted: boolean,
  navigate: NavigateFunction,
) => {
  const session: TeacherSession = {
    ...pending,
    courseVerified: true,
    onboardingCompleted,
    loggedInAt: Date.now(),
  };
  sessionStorage.removeItem(PENDING_KEY);
  sessionStorage.setItem(TEACHER_KEY, JSON.stringify(session));
  navigate(routes.dashboard, { replace: true });
};

const getPending = (): PendingTeacher | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingTeacher;
  } catch {
    return null;
  }
};

type GateStep = "brand" | "login" | "course-code";

const resolveInitialStep = (): GateStep => (getPending() ? "course-code" : "brand");

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.2 },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const tgFieldClass =
  "w-full h-12 rounded-xl border border-[#1b4d22]/20 tg-gradient-field px-4 text-[#191c1e] shadow-sm placeholder:text-[#414940]/55 focus:outline-none focus:ring-2 focus:ring-[#37693b]/35 focus:border-[#37693b]/40";

const tgChipClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#1b4d22]/30 bg-gradient-to-br from-white via-[#1b4d22] to-[#00360e] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:shadow-md hover:opacity-95 active:scale-[0.98]";

const tgSubmitClass =
  "w-full h-14 mt-4 rounded-xl tg-gradient-waves font-semibold text-white shadow-lg shadow-[#00360e]/25 transition-all hover:opacity-95 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 inline-flex items-center justify-center gap-2";

const TeacherGate = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<GateStep>(resolveInitialStep);
  const [teacherId, setTeacherId] = useState("");
  const [password, setPassword] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingTeacher | null>(null);

  useEffect(() => {
    if (getTeacherSession()) {
      navigate(routes.dashboard, { replace: true });
      return;
    }
    const p = getPending();
    if (p) {
      setPending(p);
      setStep("course-code");
      setCourseCode("");
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId.trim() || !password) return;
    setError(null);
    setLoading(true);
    try {
      const result = await loginTeacher(teacherId, password);
      const pendingSession: PendingTeacher = {
        teacherId: result.teacherId,
        name: result.name,
        subjectTheme: result.subjectTheme,
        subjectTitle: result.subjectTitle,
        courseCode: result.courseCode,
      };
      if (result.courseCodeVerified) {
        openTeacherSession(pendingSession, result.onboardingCompleted, navigate);
        toast.success(`Welcome back, ${result.name}`);
        return;
      }
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(pendingSession));
      setPending(pendingSession);
      setStep("course-code");
      setPassword("");
      toast.success(`Welcome, ${result.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCourseCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending || !courseCode.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const ok = await confirmTeacherCourseCode(pending.teacherId, courseCode);
      if (!ok) throw new Error("Course ID does not match your subject.");
      openTeacherSession(pending, false, navigate);
      toast.success("Course verified — opening portal");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verification failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const backToLogin = () => {
    sessionStorage.removeItem(PENDING_KEY);
    setPending(null);
    setStep("login");
    setCourseCode("");
    setError(null);
  };

  const goToLogin = useCallback(() => setStep("login"), []);

  const showLoginShell = step === "login" || step === "course-code";

  return (
    <>
      <AnimatePresence mode="wait">
        {step === "brand" && (
          <motion.div
            key="brand"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <TeacherGateBrandIntro onContinue={goToLogin} />
          </motion.div>
        )}
      </AnimatePresence>

      {showLoginShell && (
    <main className="flex min-h-screen w-full bg-[#f7f9fb] font-sans text-[#191c1e] selection:bg-[#b8f1b6]/40 p-2 transition-all duration-500 lg:h-screen lg:overflow-hidden lg:p-4">
      {/* Left — hero (Elyon green gradient) */}
      <section className="relative hidden lg:flex w-[52%] flex-col items-center justify-end pb-32 px-12 text-white rounded-3xl overflow-hidden shadow-2xl h-full">
        <div className="absolute inset-0 tg-gradient-waves" aria-hidden />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#00360e]/30 via-[#1b4d22]/50 to-[#002106]/95"
          aria-hidden
        />
        <div className="tg-hero-grain pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute top-[-10%] right-[-10%] h-[120%] w-[120%] rotate-45 rounded-full border-[40px] border-[#8efb7c]/25 blur-3xl opacity-40" aria-hidden />

        <motion.div
          className="relative z-10 w-full max-w-xs space-y-8"
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={heroItemVariants} className="flex items-center gap-3">
            <img
              src={logo}
              alt="ElyonGraded"
              className="h-16 w-16 shrink-0 rounded-2xl bg-white p-2 object-contain shadow-md md:h-20 md:w-20"
            />
            <span className="text-xl font-semibold tracking-tight text-white">
              Elyon<span className="text-white/80">Graded</span>
            </span>
          </motion.div>

          <motion.div variants={heroItemVariants} className="space-y-3">
            <h1 className="text-4xl font-medium tracking-tight whitespace-nowrap text-white">
              Join ElyonGraded
            </h1>
            <p className="text-white/60 text-sm leading-relaxed px-4">
              Follow these 3 quick phases to open your teacher space — sign in, confirm your course
              ID, then manage grades.
            </p>
          </motion.div>

          <motion.div variants={heroItemVariants} className="space-y-3">
            <StepItem number={1} text="Teacher ID & password" active={step === "login"} />
            <StepItem number={2} text="Confirm your course ID" active={step === "course-code"} />
            <StepItem number={3} text="Open your dashboard" />
          </motion.div>
        </motion.div>
      </section>

      {/* Right — form (white + green gradients) */}
      <section className="tg-form-panel flex flex-1 flex-col items-center justify-center overflow-y-auto py-12 px-4 sm:px-12 lg:overflow-hidden lg:rounded-3xl lg:py-6 lg:px-16 lg:shadow-inner xl:px-24">
        <div className="tg-form-panel-glow rounded-3xl" aria-hidden />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative z-10 w-full max-w-xl space-y-8 sm:space-y-10 lg:space-y-6"
        >
          <div className="mb-4 flex flex-col items-center gap-2 lg:hidden">
            <img
              src={logo}
              alt="ElyonGraded"
              className="h-20 w-20 rounded-2xl bg-white p-2.5 object-contain shadow-md sm:h-24 sm:w-24"
            />
            <span className="text-lg font-semibold tracking-tight text-[#00360e]">ElyonGraded</span>
          </div>

          <header className="space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-semibold tracking-tight text-[#00360e]">
              {step === "login" ? "Teacher sign in" : "Confirm course ID"}
            </h2>
            <p className="text-sm text-[#414940]">
              {step === "login"
                ? "Input your Teacher ID and password to begin."
                : pending
                  ? `Enter the course ID that matches ${pending.subjectTitle}.`
                  : "Verify your course ID to continue."}
            </p>
          </header>

          <SocialButton
            icon={<LifeBuoy className="h-5 w-5" />}
            label="Get help"
            href={routes.help}
            className="w-full"
          />

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-[#c1c9bd]/60" />
            <span className="shrink-0 bg-transparent px-4 text-xs font-semibold uppercase tracking-widest text-[#72796f]">
              Or
            </span>
            <div className="grow border-t border-[#c1c9bd]/60" />
          </div>

          <AnimatePresence mode="wait">
            {step === "login" ? (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.35 }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                <InputGroup
                  id="teacher-id"
                  label="Teacher ID"
                  placeholder="e.g. MTH-T01"
                  value={teacherId}
                  onChange={(v) => {
                    setTeacherId(v);
                    setError(null);
                  }}
                  autoComplete="username"
                />

                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-semibold text-[#00360e]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError(null);
                      }}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className={`${tgFieldClass} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#72796f] hover:text-[#00360e]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-xs text-[#72796f]">Requires at least 8 symbols.</p>
                </div>

                {error && <ErrorBanner message={error} />}

                <button
                  type="submit"
                  disabled={loading || !teacherId.trim() || !password}
                  className={tgSubmitClass}
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  {loading ? "Signing in…" : "Continue"}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="course"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.35 }}
                onSubmit={handleCourseCode}
                className="space-y-4"
              >
                {pending && (
                  <div className="rounded-xl border border-[#1b4d22]/20 tg-gradient-field px-4 py-3 text-sm shadow-sm">
                    <div className="font-semibold text-[#00360e]">{pending.name}</div>
                    <div className="mt-0.5 text-[#414940]">{pending.subjectTitle}</div>
                  </div>
                )}

                <div className="space-y-2">
                  <label
                    htmlFor="course-id"
                    className="flex items-center gap-2 text-sm font-semibold text-[#00360e]"
                  >
                    <BookOpen className="h-4 w-4 text-[#37693b]" />
                    Course ID
                  </label>
                  <input
                    id="course-id"
                    value={courseCode}
                    onChange={(e) => {
                      setCourseCode(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. MTH 101"
                    className={`${tgFieldClass} font-mono`}
                  />
                </div>

                {error && <ErrorBanner message={error} />}

                <button
                  type="submit"
                  disabled={loading || !courseCode.trim()}
                  className={tgSubmitClass}
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  {loading ? "Verifying…" : "Open dashboard"}
                </button>

                <button
                  type="button"
                  onClick={backToLogin}
                  className="w-full pt-1 text-sm text-[#72796f] transition-colors hover:text-[#00360e]"
                >
                  ← Back to sign in
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <p className="text-center text-sm text-[#414940]">
            <a
              href={mainAppHref(routes.student.login)}
              className="font-medium text-[#006e09] underline underline-offset-4 hover:text-[#00360e]"
            >
              Student? Log in
            </a>
          </p>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#72796f]">
            <Lock className="h-3.5 w-3.5" /> Authorised teachers only
          </p>
        </motion.div>
      </section>
    </main>
      )}
    </>
  );
};

function ErrorBanner({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-800"
    >
      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
      {message}
    </motion.div>
  );
}

function StepItem({
  number,
  text,
  active,
}: {
  number: number;
  text: string;
  active?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 ${
        active
          ? "bg-white text-[#00360e] border border-[#8efb7c]/40 shadow-lg shadow-[#00360e]/20"
          : "border border-[#8efb7c]/10 bg-[#00360e]/55 text-white backdrop-blur-sm"
      }`}
    >
      <div
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
          active ? "bg-[#00360e] text-white" : "bg-[#8efb7c]/15 text-[#b8f1b6]/70"
        }`}
      >
        {number}
      </div>
      <span className="text-sm font-medium tracking-tight">{text}</span>
    </div>
  );
}

function SocialButton({
  icon,
  label,
  href,
  className,
}: {
  icon: ReactNode;
  label: string;
  href: string;
  className?: string;
}) {
  return (
    <Link to={href} className={cn(tgChipClass, className)}>
      {icon}
      {label}
    </Link>
  );
}

function InputGroup({
  id,
  label,
  placeholder,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-semibold text-[#00360e]">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={tgFieldClass}
      />
    </div>
  );
}

export default TeacherGate;
