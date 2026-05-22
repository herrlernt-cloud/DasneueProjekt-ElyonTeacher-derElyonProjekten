import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowRight,
  ClipboardPen,
  ClipboardPlus,
  GraduationCap,
  MessageSquareText,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TeacherSession } from "@/pages/TeacherGate";
import logo from "@/assets/elyongraded-logo.png";
import { TeacherPortalCard } from "@/components/teacher/TeacherPortalCard";
import {
  TEACHER_SUPPORT_PHONE,
  teacherSupportTelHref,
} from "@/lib/teacher-support";

/** e.g. "Mr. Zena Negash" → "Hi Mr. Zena" */
const teacherGreetingLine = (fullName: string): string => {
  const trimmed = fullName.trim();
  const honorificMatch = trimmed.match(/^(Mr\.|Mrs\.|Ms\.|Dr\.)\s+(.+)$/i);
  if (honorificMatch) {
    const honorific = honorificMatch[1];
    const firstName = honorificMatch[2].split(/\s+/)[0];
    return `Hi ${honorific} ${firstName}`;
  }
  const first = trimmed.split(/\s+/).filter(Boolean)[0] ?? "Teacher";
  return `Hi ${first}`;
};

const slides = [
  {
    id: "welcome",
    title: "Welcome to ElyonGraded",
    description:
      "Your teacher workspace for managing class grades and student recommendations in one focused portal.",
    Icon: GraduationCap,
  },
  {
    id: "add-grades",
    title: "Add grades",
    description:
      "Choose a section, pick a student, and enter marks for each assessment component as they are published.",
    Icon: ClipboardPlus,
  },
  {
    id: "edit-grades",
    title: "Edit grades",
    description:
      "Update submitted grades when corrections are needed. Your password is required before editing secured entries.",
    Icon: ClipboardPen,
  },
  {
    id: "recommendations",
    title: "Write recommendations",
    description:
      "Draft and save recommendation letters for students in your subject — organised by class section.",
    Icon: MessageSquareText,
  },
  {
    id: "support",
    title: "Need help?",
    description:
      "Contact the Superadmin for any problem with your account, course access, grades, or the portal.",
    Icon: Phone,
    phone: TEACHER_SUPPORT_PHONE,
  },
] as const;

export function TeacherWelcomeDialog({
  open,
  teacher,
  onClose,
}: {
  open: boolean;
  teacher: TeacherSession;
  onClose: () => void | Promise<void>;
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false });
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActiveIndex(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  React.useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => emblaApi?.scrollTo(0), 50);
    }
  }, [open, emblaApi]);

  const isFirstSlide = activeIndex === 0;
  const isLastSlide = activeIndex === slides.length - 1;
  const activeSlide = slides[activeIndex];

  const handleNext = () => {
    if (isLastSlide) {
      void onClose();
      return;
    }
    emblaApi?.scrollNext();
  };

  const greeting = teacherGreetingLine(teacher.name);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#00360e]/15 p-4 backdrop-blur-[3px]"
          onClick={() => void onClose()}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="teacher-onboarding-title"
            aria-modal
          >
            <TeacherPortalCard className="shadow-elegant" contentClassName="overflow-hidden">
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex">
                {slides.map((slide, idx) => {
                  const Icon = slide.Icon;
                  return (
                    <div
                      key={slide.id}
                      className="min-w-0 flex-[0_0_100%] px-8 pt-10 pb-6"
                    >
                      <div className="flex flex-col items-center text-center">
                        {idx === 0 ? (
                          <div className="mb-6 grid h-24 w-24 place-items-center rounded-2xl border border-[#8efb7c]/25 bg-white shadow-md">
                            <img
                              src={logo}
                              alt="ElyonGraded"
                              className="h-20 w-20 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="mb-6 grid h-24 w-24 place-items-center rounded-2xl border border-[#1b4d22]/15 tg-gradient-field">
                            <Icon size={44} className="text-[#006e09]" strokeWidth={1.8} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-8 pb-8 space-y-6">
              <div className="flex items-center gap-2">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => emblaApi?.scrollTo(index)}
                    aria-label={`Go to ${slide.title}`}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      index === activeIndex
                        ? "bg-[#1b4d22]"
                        : "bg-[#c1c9bd]/60 hover:bg-[#8efb7c]/40",
                    )}
                  />
                ))}
              </div>

              <div className="min-h-[9.5rem] flex flex-col items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="w-full flex flex-col items-center text-center"
                  >
                    {activeSlide.id === "welcome" ? (
                      <>
                        <p className="font-display text-3xl font-bold leading-tight tracking-tight text-[#00360e] sm:text-[2rem]">
                          {greeting}
                        </p>
                        <h2
                          id="teacher-onboarding-title"
                          className="mt-3 font-display text-xl font-semibold text-[#1b4d22]"
                        >
                          {activeSlide.title}
                        </h2>
                        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-[#414940]">
                          Manage {teacher.subjectTitle} grades and student recommendations from
                          your dashboard — all in one focused teacher portal.
                        </p>
                      </>
                    ) : activeSlide.id === "support" ? (
                      <>
                        <h2
                          id="teacher-onboarding-title"
                          className="font-display text-2xl font-bold text-[#00360e]"
                        >
                          {activeSlide.title}
                        </h2>
                        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#414940]">
                          {activeSlide.description}
                        </p>
                        <a
                          href={teacherSupportTelHref}
                          className="tg-gradient-field mx-auto mt-6 flex w-full max-w-[280px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#1b4d22]/20 px-6 py-5 text-center transition-colors hover:border-[#37693b]/35"
                        >
                          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#72796f]">
                            Superadmin
                          </span>
                          <span className="inline-flex items-center justify-center gap-2 font-display text-2xl font-bold tracking-wide text-[#00360e] tabular-nums sm:text-3xl">
                            <Phone className="h-6 w-6 shrink-0 text-[#006e09]" aria-hidden />
                            {TEACHER_SUPPORT_PHONE}
                          </span>
                        </a>
                      </>
                    ) : (
                      <>
                        <h2
                          id="teacher-onboarding-title"
                          className="font-display text-2xl font-bold text-[#00360e]"
                        >
                          {activeSlide.title}
                        </h2>
                        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#414940]">
                          {activeSlide.description}
                        </p>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    isFirstSlide ? void onClose() : emblaApi?.scrollPrev()
                  }
                  className="rounded-xl px-3 py-2 text-sm font-medium text-[#72796f] transition-colors hover:bg-[#e8f5e9]/80 hover:text-[#00360e]"
                >
                  {isFirstSlide ? "Skip" : "Back"}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="group tg-gradient-waves inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#00360e]/20 transition-all hover:opacity-95"
                >
                  {isLastSlide ? "Get Started" : "Next"}
                  <ArrowRight
                    size={16}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </button>
              </div>
            </div>
            </TeacherPortalCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default TeacherWelcomeDialog;
