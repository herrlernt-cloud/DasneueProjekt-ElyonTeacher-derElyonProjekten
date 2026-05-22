import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { clearStaleSupabaseAuth } from "@/lib/supabase";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { routes, legacyRedirects } from "@/lib/routes";
import TeacherGate from "./pages/TeacherGate.tsx";
import Teacher from "./pages/Teacher.tsx";
import TeacherHelp from "./pages/TeacherHelp.tsx";
import NotFound from "./pages/NotFound.tsx";
import { PageTitleSync } from "./components/PageTitleSync";

const LegacyRedirect = ({ path }: { path: string }) => {
  const target = legacyRedirects[path];
  if (!target) return <Navigate to={routes.login} replace />;
  return <Navigate to={routes[target]} replace />;
};

const App = () => {
  useEffect(() => {
    clearStaleSupabaseAuth();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-right" richColors />
        <BrowserRouter>
          <PageTitleSync />
          <Routes>
            <Route path={routes.home} element={<Navigate to={routes.login} replace />} />
            <Route path={routes.login} element={<TeacherGate />} />
            <Route path={routes.help} element={<TeacherHelp />} />
            <Route path={routes.dashboard} element={<Teacher />} />

            {Object.keys(legacyRedirects).map((legacyPath) => (
              <Route
                key={legacyPath}
                path={legacyPath}
                element={<LegacyRedirect path={legacyPath} />}
              />
            ))}

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
