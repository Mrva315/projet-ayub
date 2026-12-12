"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/** Referme le menu déroulant (balise <details> parente) dès qu'on change de page. */
export default function CloseMenuOnNavigate() {
  const ref = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    ref.current?.closest("details")?.removeAttribute("open");
  }, [pathname, search]);
  return <span ref={ref} hidden />;
}
