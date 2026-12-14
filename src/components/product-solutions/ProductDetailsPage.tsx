"use client";

import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import Image from "next/image";
import Link from "next/link";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { BASE_URL } from "@/config/config";
import { useRef } from "react";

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

interface ProductDetailsPageProps {
  product: Product;
  slug:string;
  category: {
    name: string;
    slug: string;
  };
  categories: Array<{
    id?: string | number;
    name: string;
    slug: string;
  }>;
  relatedProducts: Product[];
}

const placeholderImage = "/assets/images/placeholders/product.webp";

export default function ProductDetailsPage({
  product,
  category,
  categories,
  relatedProducts,
  slug
}: ProductDetailsPageProps) {
  const relatedProductsPointer = useRef<{
    startX: number;
    startY: number;
    dragged: boolean;
  } | null>(null);
  const images = [
    ...(product.image
      ? [{ src: product.image, caption: product.image_caption }]
      : []),
    ...(product.mapping_items?.images ?? [])
      .filter((item): item is { image: string; caption?: string } =>
        Boolean(item.image),
      )
      .map((item) => ({ src: item.image, caption: item.caption })),
  ].filter(
    (image, index, allImages) =>
      allImages.findIndex((candidate) => candidate.src === image.src) === index,
  );
  const slides = images.length
    ? images
    : [{ src: placeholderImage, caption: undefined }];

  const openImageGallery = (startIndex: number) => {
    Fancybox.show(
      images.map(({ src, caption }) => ({
        src,
        type: "image",
        caption: caption || product.name,
      })),
      { startIndex },
    );
  };

  return (
    <main className="product-detail-page ">
      <div className="product_modal_content ">
        {/* <div className="product_modal_close">
                    <Link
                        href={`/product-solutions/${category.slug}`}
                        className="product-detail-back"
                    >
                        Back
                    </Link>
                </div> */}
        <div className="products_systems_detail">
          <div className="container">
            <div className="back_btn">
              <Link href={`${BASE_URL}product-solutions/${slug}`} className="custom_btn" role="button">Back</Link>
            </div>
            <div className="products_systems_detail_grd nav_active">
              <nav
                className="prodcut-nav nav-open"
                aria-label="Product categories"
              >
                <ul>
                  {categories.map((item) => {
                    if(!item.slug.includes('emerging-technologies')){
                      return <li
                        key={item.slug}
                        className={item.slug === category.slug ? "active" : ""}
                      >
                        <Link href={`${BASE_URL}product-solutions/${item.slug}`}>
                          {item.name}
                        </Link>
                      </li>
                    }
                    
                  })}
                </ul>
              </nav>
              <div className="pro_tab">
                <div className="product_modal_grid">
                  <div className="product_image">
                    <figure>
                      <Swiper
                        key={product.id}
                        className="product-image-swiper"
                        modules={[Pagination, Autoplay, Navigation]}
                        slidesPerView={1}
                        loop={images.length > 1}
                        autoplay={{
                          delay: 3000,
                          disableOnInteraction: false,
                        }}
                        navigation={{
                          nextEl: ".product-detail-next",
                          prevEl: ".product-detail-prev",
                        }}
                      >
                        {slides.map((item, index) => (
                          <SwiperSlide
                            key={`${item.src}-${index}`}
                            className={product.padding ? "padding" : ""}
                          >
                            <Image
                              src={item.src}
                              className="img-fluid w-100"
                              width={850}
                              height={850}
                              alt={product.name}
                              priority={index === 0}
                            />
                            {item.caption && (
                              <div className="image_title">
                                <p className="name">{item.caption}</p>
                              </div>
                            )}
                            {images.length > 0 && (
                              <button
                                type="button"
                                className="product-image-zoom"
                                aria-label={`Zoom image ${index + 1} of ${product.name}`}
                                onClick={() => openImageGallery(index)}
                              >
                                <Image
                                  src="/assets/icons/zoombtn.svg"
                                  alt="zoom icon"
                                  width={39}
                                  height={39}
                                />
                              </button>
                            )}
                          </SwiperSlide>
                        ))}
                      </Swiper>

                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="swiper_custom_prev product-detail-prev"
                            aria-label="Previous product image"
                          >
                            <Image
                              src="/assets/icons/left-arrow.svg"
                              alt="left arrow"
                              width={52}
                              height={52}
                            />
                          </button>
                          <button
                            type="button"
                            className="swiper_custom_next product-detail-next"
                            aria-label="Next product image"
                          >
                            <Image
                              src="/assets/icons/right-arrow-white.svg"
                              alt="right arrow"
                              width={52}
                              height={52}
                            />
                          </button>
                        </>
                      )}
                    </figure>
                  </div>

                  <div>
                    {/* <Breadcrumbs data={breadcrumbData} /> */}
                    <div className="product_content">
                      <h1 className="font45" id="product-detail-title">
                        {product.name}
                      </h1>
                      <div id="modalDynamicBody">
                        {product.description && (
                          <div className="sort_desc_bx">
                            <p
                              dangerouslySetInnerHTML={{
                                __html: product.description,
                              }}
                            />
                          </div>
                        )}
                        {product.mapping_items?.lists?.map((item, index) => (
                          <div key={index}>
                            <h3
                              dangerouslySetInnerHTML={{
                                __html: item.title || "",
                              }}
                            />
                            <div
                              className="produc_btmdesc"
                              dangerouslySetInnerHTML={{
                                __html: item.description || "",
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                {relatedProducts.length > 0 && (
                  <section
                    className="related-products"
                    aria-labelledby="related-products-title"
                  >
                    <div className="related-products-heading">
                      <h2 className="font28" id="related-products-title">
                        Related Products
                      </h2>
                      {relatedProducts.length > 1 && (
                        <div className="related-products-controls">
                          <button
                            type="button"
                            className="related-products-prev"
                            aria-label="Previous related products"
                          >
                            <Image
                              src="/assets/icons/left-arrow.svg"
                              alt="left arrow"
                              width={16}
                              height={16}
                            />
                          </button>
                          <button
                            type="button"
                            className="related-products-next"
                            aria-label="Next related products"
                          >
                            <Image
                              src="/assets/icons/right-arrow-white.svg"
                              alt="right arrow"
                              width={16}
                              height={16}
                            />
                          </button>
                        </div>
                      )}
                    </div>
                    <div
                      className="related-products-swiper-gesture"
                      data-dragged="false"
                      onPointerDownCapture={(event) => {
                        relatedProductsPointer.current = {
                          startX: event.clientX,
                          startY: event.clientY,
                          dragged: false,
                        };
                        event.currentTarget.setAttribute("data-dragged", "false");
                      }}
                      onPointerMoveCapture={(event) => {
                        const pointer = relatedProductsPointer.current;
                        if (
                          pointer &&
                          (Math.abs(event.clientX - pointer.startX) > 8 ||
                            Math.abs(event.clientY - pointer.startY) > 8)
                        ) {
                          pointer.dragged = true;
                          event.currentTarget.setAttribute("data-dragged", "true");
                        }
                      }}
                      onClickCapture={(event) => {
                        if (relatedProductsPointer.current?.dragged) {
                          event.preventDefault();
                          event.stopPropagation();
                        }
                        event.currentTarget.setAttribute("data-dragged", "false");
                        relatedProductsPointer.current = null;
                      }}
                    >
                      <Swiper
                        className="related-products-swiper"
                        modules={[Navigation, Pagination]}
                        slidesPerView={3}
                        spaceBetween={16}
                        navigation={{
                          prevEl: ".related-products-prev",
                          nextEl: ".related-products-next",
                        }}
                        pagination={{ clickable: true }}
                        breakpoints={{
                          0: { slidesPerView: 1 },
                          576: { slidesPerView: 2 },
                          992: { slidesPerView: 3 },
                        }}
                        preventClicks
                        preventClicksPropagation
                        threshold={8}
                      >
                        {relatedProducts.map((relatedProduct) => (
                          <SwiperSlide key={relatedProduct.id}>
                            <Link
                              className="product_item related-product-card"
                              href={`/${category.slug}/${relatedProduct.slug}`}
                              aria-label={`View ${relatedProduct.name} details`}
                            >
                              {/* <span className="plus_icon" aria-hidden="true">
                                <Image
                                  src="/assets/icons/plus-icon.svg"
                                  alt="plus icon"
                                  width={24}
                                  height={24}
                                />
                              </span> */}
                              <figure>
                                <Image
                                  src={relatedProduct.image || placeholderImage}
                                  className="img-fluid"
                                  width={275}
                                  height={265}
                                  alt={relatedProduct.name}
                                  loading="lazy"
                                />
                              </figure>
                              <p>{relatedProduct.name}</p>
                            </Link>
                          </SwiperSlide>
                        ))}
                      </Swiper>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
