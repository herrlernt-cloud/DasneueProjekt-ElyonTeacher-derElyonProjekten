import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { PAGE_TITLES } from "@/lib/page-titles";
import { routes } from "@/lib/routes";

const titleForPath = (pathname: string): string => {
  if (matchPath(routes.home, pathname) || matchPath(routes.login, pathname)) {
    return PAGE_TITLES.login;
  }
  if (matchPath(routes.help, pathname)) return PAGE_TITLES.help;
  if (matchPath(routes.dashboard, pathname)) return PAGE_TITLES.dashboard;
  return PAGE_TITLES.notFound;
};

export const PageTitleSync = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);

  return null;
};
