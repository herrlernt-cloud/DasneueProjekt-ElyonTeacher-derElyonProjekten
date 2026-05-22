/** Teacher portal routes */
export const routes = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  help: "/help",
  /** Student paths live on the Elyon-G main app */
  student: {
    login: "/student/login",
  },
} as const;

/** Full URL for links to the Elyon-G main app (student portal, etc.) */
export const mainAppHref = (path: string): string => {
  const configured = import.meta.env.VITE_MAIN_APP_URL as string | undefined;
  const base =
    configured?.replace(/\/$/, "") ??
    (import.meta.env.DEV ? "http://localhost:8080" : "");
  if (!base) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};

/** Legacy paths from Elyon-G main app */
export const legacyRedirects: Record<string, keyof typeof routes> = {
  "/teacher/login": "login",
  "/teacher/dashboard": "dashboard",
  "/teacher/help": "help",
  "/teacher/gate": "login",
  "/teacher": "dashboard",
};
