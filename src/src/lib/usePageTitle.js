import { useEffect } from "react";

const SITE = "TinyR";

/** Sets the browser tab title: "My links · TinyR", or `title` as is with { exact: true }. */
export function usePageTitle(title, { exact = false } = {}) {
  useEffect(() => {
    document.title = exact ? title : title ? `${title} · ${SITE}` : SITE;
  }, [title, exact]);
}
