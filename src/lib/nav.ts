import { useEffect, useState } from "react";

export type PageId =
  | "home" | "tracker" | "reminders" | "growth" | "vaccines" | "medical" | "guide" | "milestones" | "care" | "danger"
  | "duas" | "amal" | "names" | "trad" | "mother" | "tools" | "sounds" | "journal" | "report" | "settings" | "sources";

export interface Route { page: PageId; param?: string }
const parse = (): Route => {
  const [page, param] = window.location.hash.replace(/^#\/?/, "").split("/");
  return { page: (page || "home") as PageId, param: param ? decodeURIComponent(param) : undefined };
};
export const go = (page: PageId, param?: string) => {
  window.location.hash = `/${page}${param ? `/${encodeURIComponent(param)}` : ""}`;
};
export const useRoute = (): Route => {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const f = () => setR(parse());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return r;
};
