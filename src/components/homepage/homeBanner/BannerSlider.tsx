"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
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

  // current = jo slide ab split-reveal se khul rahi hai
  // prev    = purani slide jo neeche dikhti rehti hai
  const [current, setCurrent] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const currentRef = useRef(0);

  const handleChange = (swiper: SwiperType) => {
    const next = swiper.realIndex;
    if (next === currentRef.current) return;
    setPrev(currentRef.current);
    setCurrent(next);
    currentRef.current = next;
  };

  if (validBanners.length === 0) return null;

  return (
    <Swiper
      className="bannerSwiper"
      modules={[Autoplay, EffectFade, Navigation, Pagination]}
      slidesPerView={1}
      spaceBetween={0}
      loop={hasMultipleBanners}
      speed={1400}
      effect="fade"
      fadeEffect={{ crossFade: true }}
      autoplay={
        hasMultipleBanners
          ? { delay: 4500, disableOnInteraction: false }
          : false
      }
      pagination={
        hasMultipleBanners
          ? { el: ".bannerSwiper .swiper-pagination", clickable: true }
          : false
      }
      a11y={{ enabled: true }}
      onSlideChangeTransitionStart={handleChange}
    >
      {validBanners.map((banner, bannerIdx) => (
        <SwiperSlide
          key={`${banner.image}-${bannerIdx}`}
          className={
            bannerIdx === current
              ? "is-current"
              : bannerIdx === prev
              ? "is-prev"
              : ""
          }
        >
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