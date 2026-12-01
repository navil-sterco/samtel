"use client";

import { useEffect } from "react";
import { usePathname, useParams } from "next/navigation";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export default function RouteBodyClass() {
  const pathname = usePathname();
  const params = useParams();
  const isProductDetail = Boolean(params?.productSlug);

  useEffect(() => {
    const segments = pathname.split("/").filter(Boolean);
    const classes: string[] = [];

    if (pathname === "/") {
      classes.push("homepage");
    } else if (pathname === "/leadership") {
      classes.push("leadership_page");
    } else {
      const routeClass = slugify(segments.join("-"));
      if (routeClass) classes.push(routeClass);
    }

    if (segments.length > 1) {
      const sectionClass = slugify(segments[0]);
      if (sectionClass) classes.push(`${sectionClass}-page`);
    }

    // app/[slug]/[productSlug]/page.tsx
    if (isProductDetail) {
      classes.push("product-solutions-page");
    }

    const unique = Array.from(new Set(classes));
    if (!unique.length) return;

    document.body.classList.add(...unique);
    return () => document.body.classList.remove(...unique);
  }, [pathname, isProductDetail]);

  return null;
}