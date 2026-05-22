import { Link } from "react-router-dom";
import { ArrowLeft, LifeBuoy, Phone } from "lucide-react";
import { TeacherPortalCard } from "@/components/teacher/TeacherPortalCard";
import {
  TEACHER_SUPPORT_PHONE,
  teacherSupportTelHref,
} from "@/lib/teacher-support";
import { routes } from "@/lib/routes";

type Props = {
  backTo?: string;
  backLabel?: string;
};

export function TeacherSupportPanel({
  backTo = routes.login,
  backLabel = "Back to teacher sign in",
}: Props) {
  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <Link
        to={backTo}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#414940] transition-colors hover:text-[#00360e]"
      >
        <ArrowLeft className="h-4 w-4" />
        {backLabel}
      </Link>

      <TeacherPortalCard contentClassName="space-y-6 p-6 md:p-8 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#8efb7c]/30 bg-[#e8f5e9]/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#006e09]">
          <LifeBuoy className="h-3.5 w-3.5" />
          Teacher support
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#00360e] md:text-3xl">
            Need help?
          </h1>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-[#414940]">
            Contact the Superadmin for account access, course IDs, grades, recommendations, or
            portal issues.
          </p>
        </div>

        <a
          href={teacherSupportTelHref}
          className="tg-gradient-field mx-auto flex w-full max-w-[300px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#1b4d22]/20 px-6 py-5 transition-colors hover:border-[#37693b]/35"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#72796f]">
            Superadmin phone
          </span>
          <span className="inline-flex items-center justify-center gap-2 font-display text-2xl font-bold tracking-wide text-[#00360e] tabular-nums sm:text-3xl">
            <Phone className="h-6 w-6 shrink-0 text-[#006e09]" aria-hidden />
            {TEACHER_SUPPORT_PHONE}
          </span>
        </a>

        <p className="text-xs text-[#72796f]">Tap to call on your device.</p>
      </TeacherPortalCard>
    </div>
  );
}
