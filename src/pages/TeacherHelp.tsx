import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { TeacherSupportPanel } from "@/components/teacher/TeacherSupportPanel";
import { routes } from "@/lib/routes";

const TeacherHelp = () => {
  const location = useLocation();
  const fromDashboard =
    (location.state as { from?: string } | null)?.from === "dashboard";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="min-h-screen bg-[#f7f9fb] px-4 py-10 text-[#00360e]">
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <TeacherSupportPanel
          backTo={fromDashboard ? routes.dashboard : routes.login}
          backLabel={
            fromDashboard ? "Back to teacher portal" : "Back to teacher sign in"
          }
        />
      </motion.main>
    </div>
  );
};

export default TeacherHelp;
