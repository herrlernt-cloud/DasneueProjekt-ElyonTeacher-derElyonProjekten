import { useEffect } from "react";
import logo from "@/assets/elyongraded-logo.png";

const AUTO_ADVANCE_MS = 3200;

type Props = {
  onContinue: () => void;
};

export function TeacherGateBrandIntro({ onContinue }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onContinue, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <button
      type="button"
      onClick={onContinue}
      className="fixed inset-0 z-50 flex min-h-[100dvh] w-full flex-col bg-[#f7f9fb] font-sans text-[#191c1e] focus:outline-none md:flex-row"
      aria-label="Continue to sign in"
    >
      <section className="relative flex h-full min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden border-[#c1c9bd]/20 md:h-full md:w-full md:border-r-0">
        <div className="absolute inset-0 tg-gradient-waves opacity-90" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center z-10 md:p-12">
          <div className="mb-6 tg-logo-entrance">
            <img
              src={logo}
              alt="ElyonGraded"
              className="h-28 w-28 rounded-2xl bg-white p-4 object-contain shadow-lg sm:h-32 sm:w-32 md:h-36 md:w-36"
            />
          </div>
          <h1 className="tg-text-entrance tg-delay-1 mb-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Elyon Teachers
          </h1>
          <p className="tg-text-entrance tg-delay-2 mx-auto max-w-md px-2 text-lg font-medium leading-relaxed text-[#d4f5d2] sm:text-xl">
            Precision in grading, excellence in academic oversight.
          </p>
          
        </div>
        <div className="pointer-events-none absolute top-0 right-0 h-full w-full opacity-30">
          <div className="absolute top-[-10%] right-[-10%] h-[120%] w-[120%] rotate-45 transform-gpu rounded-full border-[40px] border-[#8efb7c] blur-3xl" />
        </div>
      </section>
    </button>
  );
}
