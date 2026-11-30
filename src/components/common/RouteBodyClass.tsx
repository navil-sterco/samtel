"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export default function RouteBodyClass() {
  const pathname = usePathname();

  useEffect(() => {
    const segments = pathname.split("/").filter(Boolean);
    const classes: string[] = [];

    // Existing behaviour
    if (pathname === "/") {
      classes.push("homepage");
    } else if (pathname === "/leadership") {
      classes.push("leadership_page");
    } else {
      const routeClass = slugify(segments.join("-"));
      if (routeClass) classes.push(routeClass);
    }

    // New: common class for every detail page (/<section>/<slug>)
    if (segments.length > 1) {
      const sectionClass = slugify(segments[0]);
      if (sectionClass) classes.push(`${sectionClass}-page`);
    }

    if (!classes.length) return;

    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [pathname]);

  return null;
}