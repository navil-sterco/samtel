"use client";

import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/navigation";
import "swiper/css/pagination";

interface BannerSliderProps {
  banners: {
    image: string;
    imagealt?: string;
    title?: string;
  }[];
}

export default function BannerSlider({ banners }: BannerSliderProps) {
  const validBanners = banners.filter((banner) => banner?.image);
  const hasMultipleBanners = validBanners.length > 1;

  if (validBanners.length === 0) return null;

  return (
    <Swiper
      className="bannerSwiper"
      modules={[Autoplay, EffectFade, Navigation, Pagination]}
      slidesPerView={1}
      spaceBetween={0}
      loop={hasMultipleBanners}
      speed={1000}
      effect="fade"
      fadeEffect={{ crossFade: true }}
      autoplay={
        hasMultipleBanners
          ? { delay: 4000, disableOnInteraction: false }
          : false
      }
      // navigation={
      //   hasMultipleBanners
      //     ? {
      //         nextEl: ".bannerSwiper .swiper-button-next",
      //         prevEl: ".bannerSwiper .swiper-button-prev",
      //       }
      //     : false
      // }
      pagination={
        hasMultipleBanners
          ? {
              el: ".bannerSwiper .swiper-pagination",
              clickable: true,
            }
          : false
      }
      a11y={{ enabled: true }}
    >
      {validBanners.map((banner, bannerIdx) => (
        <SwiperSlide key={`${banner.image}-${bannerIdx}`}>
          {banner.title && (
            <div className="banner-text">
              <h1 dangerouslySetInnerHTML={{ __html: banner.title }} />
            </div>
          )}
          <figure>
            <Image
              src={banner.image}
              alt={banner.imagealt ?? ""}
              width={1920}
              height={1080}
              sizes="(max-width: 991px) 100vw, 58vw"
              priority={bannerIdx === 0}
              quality={85}
            />
          </figure>
        </SwiperSlide>
      ))}

      {hasMultipleBanners && (
        <>
          <button
            type="button"
            className="swiper-button-prev banner-navigation"
            aria-label="Previous banner"
          />
          <button
            type="button"
            className="swiper-button-next banner-navigation"
            aria-label="Next banner"
          />
          <div className="swiper-pagination" />
        </>
      )}
    </Swiper>
  );
}
