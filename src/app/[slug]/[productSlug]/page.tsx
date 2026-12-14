import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailsPage from "@/components/product-solutions/ProductDetailsPage";
import { apiFetch } from "@/lib/api";
import { getPageSEO } from "@/lib/seo";
import InnerSection from "@/components/common/innerSection/InnerSection";
import Breadcrumbs from "@/components/common/breadcrumbs/Breadcrumbs";
import "@/styles/inner.css";
import "./product-detail-page.css";

interface Product {
  id: string | number;
  name: string;
  slug: string;
  image?: string;
  image_caption?: string;
  description?: string;
  padding?: string;
  mapping_items?: {
    lists?: Array<{
      title?: string | null;
      description?: string;
    }>;
    images?: Array<{
      image?: string;
      caption?: string;
    }>;
  };
}

interface Category {
  id?: string | number;
  name: string;
  slug: string;
}

interface ProductDetailResponse {
  status?: boolean;
  product?: Product;
  category?: {
    data?: Category;
  };
  categories?: Category[];
  related_products?: Product[];
}

interface CmsResponse {
  data?: Record<string, unknown>;
}

type RouteParams = {
  slug: string;
  productSlug: string;
};

const getProductDetails = cache(async (productSlug: string) => {
  const { data, error, status } = await apiFetch<ProductDetailResponse>(
    `product-detail/${encodeURIComponent(productSlug)}`,
    { revalidate: 60 },
  );
  
    // Genuine "not found" -> 404.
    if (status === 404) notFound();

    // Network error, timeout or 5xx -> do NOT turn this into a (cacheable) 404.
    // Throwing shows error.tsx and keeps the last good ISR page in place.
    if (status === 0 || status >= 500) {
      throw new Error(
        `product-detail failed for "${productSlug}" (status ${status}): ${String(error)}`,
      );
    }

    const product = data?.product;
    const category = data?.category?.data;

    if (error || !data?.status || !product || !category) {
      notFound();
    }


  return {
    categories: Array.isArray(data.categories) ? data.categories : [],
    category,
    product,
    relatedProducts: data.related_products ?? [],
  };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug: categorySlug, productSlug } = await params;
  const [{ product }, seo] = await Promise.all([
    getProductDetails(productSlug),
    getPageSEO(`${categorySlug}/${productSlug}`),
  ]);
  const seoTitle =
    typeof seo.title === "string" ? seo.title : seo.title.absolute;
  const hasProductSpecificSeo = seoTitle !== "Samtel";
  const seoDescription =
    seo.description === "Samtel" ? product.description : seo.description;

  return {
    title: hasProductSpecificSeo ? seo.title : product.name,
    description: seoDescription,
    keywords: seo.keywords,
    alternates: seo.alternates,
    robots: seo.robots,
    openGraph: {
      ...(seo.openGraph ?? {}),
      siteName: seo.openGraph?.siteName ?? undefined,
      title: hasProductSpecificSeo
        ? seo.openGraph?.title || seoTitle
        : product.name,
      description:
        seo.openGraph?.description === "Samtel Avionics"
          ? seoDescription
          : seo.openGraph?.description || seoDescription,
      images: seo.openGraph?.images?.length
        ? seo.openGraph.images
        : product.image
          ? [{ url: product.image }]
          : [],
    },
    twitter: product.image
      ? { card: "summary_large_image", images: [product.image] }
      : undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { productSlug, slug } = await params;
  const [
    { categories, category, product, relatedProducts },
    { data: productCMSData },
  ] = await Promise.all([
    getProductDetails(productSlug),
    apiFetch(`cms/product-solutions`),
  ]);

  const topData = {
    ...(productCMSData?.data ?? {}),
    description: null,
    breadcrumbs: [
      {
        title: category?.name,
        slug: `product-solutions/${category?.slug}`,
      },
      {
        title: product?.name,
        slug: `${category?.slug}/${product?.slug}`,
      },
    ],
  };

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(product.image ? { image: [product.image] } : {}),
    ...(product.description ? { description: product.description } : {}),
    brand: {
      "@type": "Brand",
      name: "Samtel Avionics",
    },
    aggregateRating:{
      "@type": "AggregateRating",
      ratingValue:"5",
      bestRating:"5",
      worstRating:"0",
      ratingCount:"5"
    }
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, "\\u003c"),
        }}
      />
      <div className="product_detail_page_main">
        <InnerSection data={topData} />
        <Breadcrumbs data={topData} />
        <ProductDetailsPage
          slug={slug}
          product={product}
          category={category}
          categories={categories}
          relatedProducts={relatedProducts}
        />
      </div>
    </>
  );
}
