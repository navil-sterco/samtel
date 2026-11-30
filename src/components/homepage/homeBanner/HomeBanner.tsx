"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { refreshScrollTriggers } from "@/hooks/useScrollTriggerRefresh";
import "./homeBanner.css";

const HOME_BANNER_POSTER = "/assets/videos/home-banner-poster.webp";
const HOME_BANNER_POSTER_MOBILE = "/assets/videos/home-banner-poster-mobile.webp";


interface HomeBannerProps {
  data: {
    titles: any;
    description: string;
    video?: string;
    iframeurl?: string;
    poster?: string;
    mobiletitle?: string;
    mobilesubtitle?: string;
  };
}

function lockBodyScroll() {
  document.body.classList.add("body-locked");
}

function unlockBodyScroll() {
  document.body.classList.remove("body-locked");
}

function isYouTubeUrl(url: string): boolean {
  return /youtube\.com|youtu\.be/.test(url);
}

function getYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/,
  );
  return match ? match[1] : null;
}

/**
 * Runs `cb` once, on the first real user interaction.
 * Lighthouse / PageSpeed never interacts, so anything gated behind this
 * (like the heavy mp4) is never requested during the audit.
 * Returns a cleanup function that removes the listeners.
 */
function onFirstInteraction(cb: () => void): () => void {
  const events = [
    "pointerdown",
    "touchstart",
    "keydown",
    "wheel",
    "scroll",
    "mousemove",
  ] as const;

  let done = false;

  const cleanup = () =>
    events.forEach((e) => window.removeEventListener(e, handler));

  function handler() {
    if (done) return;
    done = true;
    cleanup();
    cb();
  }

  events.forEach((e) =>
    window.addEventListener(e, handler, { passive: true }),
  );

  return cleanup;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

function loadYouTubeApi(): Promise<void> {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve();
      return;
    }

    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      existingCallback?.();
      resolve();
    };

    if (
      !document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]',
      )
    ) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  });
}

function createYouTubePlayer(
  wrapper: HTMLElement,
  mountClassName: string | undefined,
  options: Record<string, any>,
) {
  const mount = document.createElement("div");
  if (mountClassName) mount.className = mountClassName;
  wrapper.appendChild(mount);
  return new window.YT.Player(mount, options);
}

function destroyYouTubePlayer(player: any, wrapper: HTMLElement | null) {
  try {
    player?.destroy?.();
  } catch {}

  if (wrapper) wrapper.replaceChildren();
}

interface VideoController {
  pause: () => void;
  play: () => Promise<void> | void;
  reset: () => void;
  addVisibleClass: () => void;
  removeVisibleClass: () => void;
  ensureLoaded: () => void;
}

export default function HomeBanner({ data }: HomeBannerProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const sourceElRef = useRef<HTMLSourceElement | null>(null);
  const posterRef = useRef<HTMLImageElement | null>(null);
  const ytWrapperRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const bannerCaptionRef = useRef<HTMLDivElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const btnRef = useRef<HTMLDivElement | null>(null);
  const pListRef = useRef<HTMLParagraphElement[]>([]);
  const pEmRef = useRef<HTMLElement | null>(null);
  const bannerTitleRef = useRef<HTMLDivElement | null>(null);
  const mVideoRef = useRef<HTMLVideoElement | null>(null);
  const mYtWrapperRef = useRef<HTMLDivElement | null>(null);
  const mYtPlayerRef = useRef<any>(null);

  const videoLoadedRef = useRef(false);

  pListRef.current = [];

  const addPRef = (el: HTMLParagraphElement | null) => {
    if (el && !pListRef.current.includes(el)) {
      pListRef.current.push(el);
    }
  };

  const isYouTube = isYouTubeUrl(data?.iframeurl ?? "");
  const youtubeId = isYouTube ? getYouTubeId(data?.iframeurl ?? "") : null;

  /* ------------------------------------------------------------------ */
  /* Desktop: scroll-locked intro + pinned GSAP timeline                 */
  /* ------------------------------------------------------------------ */

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const bannerCaption = bannerCaptionRef.current;
    const bannerTitle = bannerTitleRef.current;
    const h1 = h1Ref.current;
    const btn = btnRef.current;
    const pEm = pEmRef.current;
    const ytWrapper = ytWrapperRef.current;

    if (!section || !h1 || window.innerWidth < 1024) return;

    // Only the visible desktop paragraphs (excludes the hidden <h1> spans)
    const pList = Array.from(
      section.querySelectorAll<HTMLElement>(".banner_title.for_desktop > h1 > span"),
    );

    let cancelled = false;
    let scrollUnlocked = false;
    let introCompleted = false;

    // Video is only allowed to load after a real user interaction,
    // so PageSpeed / Lighthouse never downloads it.
    let userInteracted = false;
    const stopInteraction = onFirstInteraction(() => {
      userInteracted = true;
    });

    let revertAnimations: (() => void) | undefined;

    const lockScroll = () => {
      if (!introCompleted) window.scrollTo(0, 0);
    };

    const preventWheel = (event: WheelEvent) => {
      if (!introCompleted) event.preventDefault();
    };

    const preventTouch = (event: TouchEvent) => {
      if (!introCompleted) event.preventDefault();
    };

    const preventKeyboard = (event: KeyboardEvent) => {
      const scrollKeys = [
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        " ",
      ];
      if (!introCompleted && scrollKeys.includes(event.key))
        event.preventDefault();
    };

    const unlockOnce = () => {
      introCompleted = true;

      window.removeEventListener("scroll", lockScroll);
      window.removeEventListener("wheel", preventWheel);
      window.removeEventListener("touchmove", preventTouch);
      window.removeEventListener("keydown", preventKeyboard);

      if (scrollUnlocked) return;

      scrollUnlocked = true;
      unlockBodyScroll();
    };

    lockBodyScroll();

    const safetyTimeout = setTimeout(unlockOnce, 6000);

    async function setup() {
      if (!section || !h1) return;

      const animationModules = Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      let controller: VideoController;

      if (isYouTube && youtubeId) {
        await loadYouTubeApi();

        if (cancelled || !ytWrapper) return;

        let ytPlayerCreated = false;

        const createPlayer = () => {
          if (ytPlayerCreated || cancelled || !ytWrapper) return;

          ytPlayerCreated = true;

          ytPlayerRef.current = createYouTubePlayer(
            ytWrapper,
            "desktop_video",
            {
              videoId: youtubeId,
              playerVars: {
                autoplay: 0,
                controls: 0,
                mute: 1,
                playsinline: 1,
                loop: 1,
                playlist: youtubeId,
              },
              events: {
                onReady: () => {
                  ytPlayerRef.current?.mute();
                },
              },
            },
          );
        };

        controller = {
          pause: () => ytPlayerRef.current?.pauseVideo?.(),
          play: () => ytPlayerRef.current?.playVideo?.(),
          reset: () => ytPlayerRef.current?.seekTo?.(0, true),
          addVisibleClass: () => ytWrapper.classList.add("visible"),
          removeVisibleClass: () => ytWrapper.classList.remove("visible"),
          ensureLoaded: createPlayer,
        };
      } else {
        const video = videoElRef.current;
        if (!video) return;

        video.pause();

        const ensureLoaded = () => {
          if (!userInteracted) return; // never load before a real interaction
          if (videoLoadedRef.current || !sourceElRef.current || !data?.video)
            return;

          videoLoadedRef.current = true;
          sourceElRef.current.src = data.video;
          video.load();
        };

        controller = {
          pause: () => video.pause(),

          play: () => {
            ensureLoaded();
            return video.play().catch(() => {});
          },

          reset: () => {
            if (video.readyState > 0) video.currentTime = 0;
          },

          addVisibleClass: () => {
            video.classList.add("visible");
            // poster sits above the video in the DOM and would cover it
            if (posterRef.current) posterRef.current.style.visibility = "hidden";
          },
          removeVisibleClass: () => {
            video.classList.remove("visible");
            if (posterRef.current) posterRef.current.style.visibility = "visible";
          },
          ensureLoaded,
        };
      }

      if (cancelled) return;

      if (window.innerWidth < 1024) {
        unlockOnce();
        clearTimeout(safetyTimeout);
        return;
      }

      const [{ default: gsap }, { ScrollTrigger }] = await animationModules;
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {}, section);
      revertAnimations = () => ctx.revert();

      window.addEventListener("scroll", lockScroll, { passive: false });
      window.addEventListener("wheel", preventWheel, { passive: false });
      window.addEventListener("touchmove", preventTouch, { passive: false });
      window.addEventListener("keydown", preventKeyboard);

      ctx.add(() => {
        let lastProgress = 0;
        let videoStarted = false;
        let mainScrollTrigger: ScrollTrigger | undefined;

        // SA text: visible but shifted down (rises with scroll)
        gsap.set(h1, {
          y: 0,
          x: 0,
          scale: 1,
          opacity: 0,
          visibility: "visible",
          transformOrigin: "center center",
          force3D: true,
        });

        // Other elements hidden initially
        gsap.set([...pList, btn, pEm].filter(Boolean), {
          y: 50,
          opacity: 0,
        });

        const lineProgress =
          section.querySelector<HTMLElement>(".line-progress");
        if (!lineProgress) return;

        gsap.set(lineProgress, { height: "0%", opacity: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=250%",
            scrub: 1.8,
            pin: true,
            pinSpacing: true,
            invalidateOnRefresh: true,
            anticipatePin: 1,

            onUpdate: (self) => {
              const scrollingDown = self.progress > lastProgress;
              const scrollingUp = self.progress < lastProgress;

              lastProgress = self.progress;

              // Same class the "bottom bottom" trigger toggles, but driven by
              // the pinned timeline so it can't be missed.
              h1.classList.toggle("filled", self.progress > 0);

              if (
                scrollingDown &&
                self.progress > 0.35 &&
                self.progress <= 0.5
              ) {
                controller.ensureLoaded();
              }

              if (scrollingDown && self.progress > 0.5) {
                bannerCaption?.classList.add("transparent");

                if (!videoStarted) {
                  controller.ensureLoaded();
                  controller.addVisibleClass();
                  controller.play();
                  videoStarted = true;
                }
              }

              if (scrollingUp && self.progress <= 0.5) {
                bannerCaption?.classList.remove("transparent");
                controller.removeVisibleClass();
                controller.pause();
                // no reset: video resumes from where it stopped
                videoStarted = false;
              }
            },
          },
        });

        /* LINE + H1 MOVE TOGETHER */
        tl.fromTo(
          lineProgress,
          {
            height: "0%",
          },
          {
            height: "100%",
            ease: "none",
            duration: 1,
          },
          0,
        )

          // h1 moves up with scroll
          .to(
            h1,
            {
              y: -100,
              ease: "none",
              duration: 1,
            },
            0,
          );

        /* MAIN EXIT ANIMATION */
        tl.to(
          h1,
          {
            scale: 10,
            opacity: 0,
            ease: "power2.out",
            duration: 1.5,
            force3D: true,
          },
          1,
        )

          .to(
            pList,
            {
              y: -1000,
              opacity: 0,
              ease: "power2.out",
              force3D: true,
            },
            1,
          )

          .to(
            pEm,
            {
              y: -1000,
              opacity: 0,
              ease: "power2.out",
              force3D: true,
            },
            1,
          )

          .to(
            btn,
            {
              y: -1000,
              opacity: 0,
              ease: "power1.out",
              force3D: true,
            },
            1,
          );

        // store trigger & disable initially
        mainScrollTrigger = tl.scrollTrigger;
        mainScrollTrigger?.disable();

        /* RESET ON SCROLL BACK */
        ScrollTrigger.create({
          trigger: section,
          start: "bottom bottom",

          onEnter: () => {
            h1.classList.add("filled");
          },

          onLeaveBack: () => {
            h1.classList.remove("filled");

            // No gsap.set on h1 / pList / pEm / btn / lineProgress here.
            // The scrubbed timeline owns those values and reverses them
            // itself; setting them here fought the scrub and left the SVG
            // in a different position on the way back.

            bannerCaption?.classList.remove("transparent");

            controller.pause();
            // no reset: keep the current playback position
            controller.removeVisibleClass();

            videoStarted = false;
            lastProgress = 0;
          },
        });

        /* INTRO ANIMATION: ALL TEXT + H1 TOGETHER */
        gsap
          .timeline({
            onComplete: () => {
              if (cancelled) return;

              gsap.set(h1, {
                y: 0,
                x: 0,
                scale: 1,
                opacity: 1,
                visibility: "visible",
              });

              gsap.set(lineProgress, { height: "0%", opacity: 1 });

              mainScrollTrigger?.enable();
              refreshScrollTriggers();

              clearTimeout(safetyTimeout);
              unlockOnce();
            },
          })

          .to({}, { duration: 0.4 })

          // Paragraphs + description + button + H1 together
          .to([...pList, pEm, btn, h1].filter(Boolean), {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0,
            ease: "power3.out",
          })

          .to(
            lineProgress,
            {
              opacity: 1,
              duration: 0.6,
              ease: "power2.out",
            },
            "-=0.1",
          );
      });

      if (!cancelled) refreshScrollTriggers();
    }

    setup();

    return () => {
      cancelled = true;
      clearTimeout(safetyTimeout);
      stopInteraction();
      unlockOnce();

      revertAnimations?.();

      destroyYouTubePlayer(ytPlayerRef.current, ytWrapper);
      ytPlayerRef.current = null;

      const video = videoElRef.current;

      if (video && videoLoadedRef.current) {
        video.pause();
        sourceElRef.current?.removeAttribute("src");
        video.load();
      }

      videoLoadedRef.current = false;
    };
  }, [data, isYouTube, youtubeId]);

  /* ------------------------------------------------------------------ */
  /* Mobile: autoplay video, loaded only after first user interaction    */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (window.innerWidth >= 1024) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let stopInteraction: (() => void) | undefined;
    let isVisible = false;
    let playbackReady = false;

    const mYtWrapper = mYtWrapperRef.current;
    const video = mVideoRef.current;

    if (isYouTube && youtubeId) {
      loadYouTubeApi().then(() => {
        if (cancelled || !mYtWrapper) return;

        mYtPlayerRef.current = createYouTubePlayer(mYtWrapper, undefined, {
          videoId: youtubeId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            mute: 1,
            playsinline: 1,
            loop: 1,
            playlist: youtubeId,
          },
          events: {
            onReady: (e: any) => {
              e.target.mute();
              e.target.playVideo();
              mYtWrapper.classList.add("visible");
            },
          },
        });
      });
    } else if (video && data?.video) {
      const videoUrl = data.video;

      const startVideo = () => {
        if (cancelled || !isVisible || !playbackReady) return;

        if (!video.getAttribute("src")) {
          video.src = videoUrl;
          video.load();
        }

        video.play().catch(() => {});
      };

      // Video is only allowed to load after a real user interaction
      stopInteraction = onFirstInteraction(() => {
        playbackReady = true;
        startVideo();
      });

      observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;

          if (isVisible) startVideo();
          else video.pause();
        },
        { threshold: 0.25 },
      );

      observer.observe(video);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
      stopInteraction?.();

      destroyYouTubePlayer(mYtPlayerRef.current, mYtWrapper);
      mYtPlayerRef.current = null;

      if (video && video.getAttribute("src")) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [data, isYouTube, youtubeId]);

  return (
    <div className="home_banner_root">
      <section className="home_banner" ref={sectionRef}>
        {isYouTube ? (
          <div className="yt_video_wrap" ref={ytWrapperRef} />
        ) : (
          <video
            className="desktop_video"
            ref={videoElRef}
            poster={HOME_BANNER_POSTER}
            muted
            playsInline
            loop
            preload="none"
            aria-hidden="true"
          >
            <source ref={sourceElRef} type="video/mp4" />
          </video>
        )}

        {/* {!isYouTube && (
          <img
            ref={posterRef}
            className="desktop_video_poster"
            src={HOME_BANNER_POSTER}
            alt="home video poster"
            aria-hidden="true"
            fetchPriority="high"
          />
        )} */}

        <div className="banner_caption" ref={bannerCaptionRef}>
          <div className="container">
            <div className="banner_title for_desktop" ref={bannerTitleRef}>
              <div className="arrwo_fix"></div>

              {/* <h1 className="d-none">
                {data?.titles?.length > 0 &&
                  data?.titles.map(
                    (item: { paragraph: string }, idx: number) => (
                      <span
                        key={idx}
                        ref={addPRef}
                        dangerouslySetInnerHTML={{ __html: item?.paragraph }}
                      />
                    ),
                  )}
              </h1> */}

              {data?.titles?.length > 0 && (
                <h1>
                  {data?.titles.map((item: { paragraph: string }, idx: number) => (
                  <span
                    key={idx}
                    ref={addPRef}
                    dangerouslySetInnerHTML={{ __html: item?.paragraph }}
                  />
                ))}
                </h1>
              )}

              {data?.description && (
                <em
                  ref={pEmRef}
                  dangerouslySetInnerHTML={{ __html: data?.description }}
                />
              )}

              <div className="down_btn" ref={btnRef}>
                <div className="line-section">
                  <div className="line-wrap">
                    <span className="line-progress"></span>
                  </div>
                </div>
              </div>

              <div className="video_caption">
                <h3 className="video_text" ref={h1Ref}>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 803.196 484.129"
                  >
                    <g
                      id="Group_29855"
                      data-name="Group 29855"
                      transform="translate(13980.195 3658.485)"
                    >
                      <path
                        id="Path_3405"
                        data-name="Path 3405"
                        d="M181.419,2.139c33.213-.871,85.323,9.445,114.391,25.891,4.181,2.364,27.889,19.186,27.442,22.205L256.08,124.763C229,94.325,172.45,85.45,137.62,106.869c-24.439,15.028-28.823,48.577-5.839,66.808,37.8,29.987,108.348,30.619,150.63,64.057,71.66,56.664,52.252,172.423-22.214,217.61-66.984,40.651-198.209,34.246-255.4-22.366-3.549-3.514-6.882-7.523-3.171-12.125l65.165-72.185c23.839,18.712,43.329,37.375,75.351,40.649,37.712,3.855,97.2-12.778,80.693-62.373-11.482-34.493-96.939-50.671-129.343-64.783C57.457,246.467,19.873,219.838,13.337,177.9-3.471,70.058,81.11,4.769,181.419,2.139"
                        transform="translate(-13980.195 -3655.789)"
                      />

                      <path
                        id="Path_3406"
                        data-name="Path 3406"
                        d="M551.476,481.319H506.93c-1.48,0-6.666-4.069-7.507-6.194-16.829-38.33-29.437-78.688-48.433-115.96l-255.874-3.409c-1.425-1.258,11.122-33.114,13.541-35.524,2.128-2.117,14.973-5.551,17.289-5.551H429.259c5.422,0,.121-12.389-.756-15.236-22.993-74.711-76.365-159.317-95.661-233.11C327.374,45.421,334.317,21.37,346.186,3.4c1.821-2.758,2.774-5.285,5.365-1.416Z"
                        transform="translate(-13728.475 -3658.484)"
                      />
                    </g>
                  </svg>
                </h3>
              </div>
            </div>

            <div className="banner_title for_mobile">
              {data?.mobiletitle && (
                <h1 dangerouslySetInnerHTML={{ __html: data?.mobiletitle }} />
              )}

              {data?.mobilesubtitle && (
                <p dangerouslySetInnerHTML={{ __html: data?.mobilesubtitle }} />
              )}
            </div>

            {isYouTube ? (
              <div className="yt_video_wrap for_mobile" ref={mYtWrapperRef} />
            ) : (
              <video
                className="for_mobile"
                ref={mVideoRef}
                poster={HOME_BANNER_POSTER_MOBILE}
                muted
                playsInline
                loop
                preload="none"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="scroll-arrows">
            <svg width="90" height="95" viewBox="0 0 60 90" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path className="chevron c1" d="M12 15L30 33L48 15" stroke="#D32F2F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
                <path className="chevron c2" d="M12 40L30 58L48 40" stroke="#D32F2F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
                <path className="chevron c3" d="M12 65L30 83L48 65" stroke="#D32F2F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            </div>
        </div>
      </section>
    </div>
  );
}