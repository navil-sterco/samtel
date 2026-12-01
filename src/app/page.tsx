import { cache } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";

import Happenings from "@/components/homepage/happenings/Happenings";
import HomeBanner from "@/components/homepage/homeBanner/HomeBanner";
import People from "@/components/homepage/people/People";
import Sustainability from "@/components/homepage/sustainability/Sustainability";
import Technology from "@/components/homepage/technology/Technology";
import WhoWe from "@/components/homepage/whoWe/WhoWe";
import { apiFetch } from "@/lib/api";
import { getPageSEO } from "@/lib/seo";

const POSTER_DESKTOP = "/assets/videos/home-banner-poster.webp";
const POSTER_MOBILE = "/assets/videos/home-banner-poster-mobile.webp";

const getHomePage = cache(() => apiFetch(`home-page`));

export async function generateMetadata(): Promise<Metadata> {
  // Run SEO + page data in parallel (getHomePage is deduped with Home below)
  const [seo, { data }] = await Promise.all([
    getPageSEO("home"),
    getHomePage(),
  ]);

  let openGraph: Metadata["openGraph"] = seo.openGraph
    ? { ...seo.openGraph, siteName: seo.openGraph.siteName ?? undefined }
    : undefined;

  const hasOgImage = Array.isArray(openGraph?.images)
    ? openGraph.images.length > 0
    : Boolean(openGraph?.images);

  let fallbackImage: string | null = null;

  if (!hasOgImage) {
    fallbackImage = data?.data?.people?.image ?? null;

    if (fallbackImage) {
      openGraph = {
        ...(openGraph ?? {}),
        images: [{ url: fallbackImage }],
      } as Metadata["openGraph"];
    }
  }

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: seo.alternates,
    robots: seo.robots,
    openGraph,
    twitter: fallbackImage
      ? { card: "summary_large_image", images: [fallbackImage] }
      : undefined,
  };
}

export default async function Home() {
  const [{ data, error }, h] = await Promise.all([getHomePage(), headers()]);

  const isMobile = /Mobi|Android|iPhone|iPod/i.test(h.get("user-agent") ?? "");

  const pageData = data?.data;

  if (!data || error) {
    return (
      <div className="min-h-[100vh] flex items-center justify-center">
        <h1 className="md:!text-[5rem] !text-[2rem] md:!font-bold !font-normal">
          Something wrong...
        </h1>
      </div>
    );
  }

  const whoWeData = {
    ...pageData?.who_we,
    categories: data?.modular?.["product-category"] ?? [],
  };

  const happeningData = {
    ...pageData?.news_and_events,
    happeningsData: data?.latestModuleEntries ?? [],
  };

  return (
    <>
      {/* Only the poster that will actually be rendered */}
      <link
        rel="preload"
        as="image"
        href={isMobile ? POSTER_MOBILE : POSTER_DESKTOP}
        fetchPriority="high"
      />

      <main className="homepage-content">
        <HomeBanner data={pageData?.banner} isMobile={isMobile} />
        <WhoWe data={whoWeData} />
        <Technology data={pageData?.technology ?? {}} />
        <People data={pageData?.people ?? {}} />
        <Sustainability data={pageData?.sustainability ?? {}} />
        <Happenings data={happeningData} />
      </main>
    </>
  );
}