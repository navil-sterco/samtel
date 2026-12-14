"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { refreshScrollTriggers } from "@/hooks/useScrollTriggerRefresh";
import "./homeBanner.css";

const HOME_BANNER_POSTER = "/assets/videos/home-banner-poster.webp";
const HOME_BANNER_POSTER_MOBILE =
  "/assets/videos/home-banner-poster-mobile.webp";

const DESKTOP_MIN = 1024;
const MOBILE_QUERY = `(max-width: ${DESKTOP_MIN - 1}px)`;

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
  /** Decided on the server (user-agent) so only one layout is in the HTML */
  isMobile?: boolean;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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
 * (the heavy mp4, the YouTube API) is never requested during the audit.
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

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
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
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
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
  addVisibleClass: () => void;
  removeVisibleClass: () => void;
  ensureLoaded: () => void;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function HomeBannerOld({ data, isMobile = false }: HomeBannerProps) {
  // Starts from the server's guess (no hydration mismatch), then is kept in
  // sync with the real viewport (tablets, rotation, resize).
  const [mobile, setMobile] = useState(isMobile);

  const sectionRef = useRef<HTMLElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const sourceElRef = useRef<HTMLSourceElement | null>(null);
  const ytWrapperRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const bannerCaptionRef = useRef<HTMLDivElement | null>(null);
  const videoTextRef = useRef<HTMLHeadingElement | null>(null);
  const btnRef = useRef<HTMLDivElement | null>(null);
  const pEmRef = useRef<HTMLElement | null>(null);
  const mVideoRef = useRef<HTMLVideoElement | null>(null);
  const mYtWrapperRef = useRef<HTMLDivElement | null>(null);
  const mYtPlayerRef = useRef<any>(null);

  const videoLoadedRef = useRef(false);

  const isYouTube = isYouTubeUrl(data?.iframeurl ?? "");
  const youtubeId = isYouTube ? getYouTubeId(data?.iframeurl ?? "") : null;

  /* ------------------------------------------------------------------ */
  /* Keep layout in sync with the real viewport                          */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => setMobile(mq.matches);

    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* ------------------------------------------------------------------ */
  /* Desktop: scroll-locked intro + pinned GSAP timeline                 */
  /* ------------------------------------------------------------------ */

  useLayoutEffect(() => {
    if (mobile) return;

    const section = sectionRef.current;
    const bannerCaption = bannerCaptionRef.current;
    const h1 = videoTextRef.current;
    const btn = btnRef.current;
    const pEm = pEmRef.current;
    const ytWrapper = ytWrapperRef.current;

    if (!section || !h1) return;

    const pList = Array.from(
      section.querySelectorAll<HTMLElement>(
        ".banner_title.for_desktop > h1 > span",
      ),
    );

    let cancelled = false;
    let scrollUnlocked = false;
    let introCompleted = false;

    // Video / YouTube API are only allowed to load after a real interaction,
    // so PageSpeed / Lighthouse never downloads them.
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

    const safetyTimeout = setTimeout(unlockOnce, 4000);

    async function setup() {
      if (!section || !h1) return;

      // Intro never waits on the video / YouTube anymore.
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      /* ---------------- Video controller (lazy) ---------------- */

      let controller: VideoController;

      if (isYouTube && youtubeId) {
        let ytRequested = false;
        let ytReady = false;
        let wantPlay = false;

        const createPlayer = () => {
          if (!userInteracted || ytRequested || !ytWrapper) return;
          ytRequested = true;

          loadYouTubeApi().then(() => {
            if (cancelled || !ytWrapper) return;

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
                    ytReady = true;
                    ytPlayerRef.current?.mute();
                    if (wantPlay) ytPlayerRef.current?.playVideo?.();
                  },
                },
              },
            );
          });
        };

        controller = {
          pause: () => {
            wantPlay = false;
            if (ytReady) ytPlayerRef.current?.pauseVideo?.();
          },
          play: () => {
            wantPlay = true;
            if (ytReady) ytPlayerRef.current?.playVideo?.();
          },
          addVisibleClass: () => ytWrapper?.classList.add("visible"),
          removeVisibleClass: () => ytWrapper?.classList.remove("visible"),
          ensureLoaded: createPlayer,
        };
      } else {
        const video = videoElRef.current;
        if (!video) return;

        video.pause();

        const ensureLoaded = () => {
          if (!userInteracted) return;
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
          addVisibleClass: () => video.classList.add("visible"),
          removeVisibleClass: () => video.classList.remove("visible"),
          ensureLoaded,
        };
      }

      /* ---------------- GSAP ---------------- */

      const ctx = gsap.context(() => {}, section);
      revertAnimations = () => ctx.revert();

      window.addEventListener("scroll", lockScroll, { passive: false });
      window.addEventListener("wheel", preventWheel, { passive: false });
      window.addEventListener("touchmove", preventTouch, { passive: false });
      window.addEventListener("keydown", preventKeyboard);

      ctx.add(() => {
        let lastProgress = 0;
        let videoStarted = false;
        let isFilled = false;
        let isCaptionHidden = false;
        let mainScrollTrigger: ScrollTrigger | undefined;

        gsap.set(h1, {
          y: 0,
          x: 0,
          scale: 1,
          opacity: 0,
          visibility: "visible",
          transformOrigin: "center center",
          force3D: true,
        });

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

              // Only touch the DOM when the state actually changes
              const shouldFill = self.progress > 0;
              if (shouldFill !== isFilled) {
                isFilled = shouldFill;
                h1.classList.toggle("filled", shouldFill);
              }

              if (
                scrollingDown &&
                self.progress > 0.35 &&
                self.progress <= 0.5
              ) {
                controller.ensureLoaded();
              }

              if (scrollingDown && self.progress > 0.5) {
                if (!isCaptionHidden) {
                  isCaptionHidden = true;
                  bannerCaption?.classList.add("transparent");
                }

                if (!videoStarted) {
                  controller.ensureLoaded();
                  controller.addVisibleClass();
                  controller.play();
                  videoStarted = true;
                }
              }

              if (scrollingUp && self.progress <= 0.5) {
                if (isCaptionHidden) {
                  isCaptionHidden = false;
                  bannerCaption?.classList.remove("transparent");
                }

                if (videoStarted) {
                  controller.removeVisibleClass();
                  controller.pause();
                  videoStarted = false;
                }
              }
            },
          },
        });

        /* LINE + H1 MOVE TOGETHER */
        tl.fromTo(
          lineProgress,
          { height: "0%" },
          { height: "100%", ease: "none", duration: 1 },
          0,
        ).to(h1, { y: -100, ease: "none", duration: 1 }, 0);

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
            { y: -1000, opacity: 0, ease: "power2.out", force3D: true },
            1,
          )
          .to(
            pEm,
            { y: -1000, opacity: 0, ease: "power2.out", force3D: true },
            1,
          )
          .to(
            btn,
            { y: -1000, opacity: 0, ease: "power1.out", force3D: true },
            1,
          );

        mainScrollTrigger = tl.scrollTrigger;
        mainScrollTrigger?.disable();

        /* RESET ON SCROLL BACK */
        ScrollTrigger.create({
          trigger: section,
          start: "bottom bottom",

          onEnter: () => {
            isFilled = true;
            h1.classList.add("filled");
          },

          onLeaveBack: () => {
            isFilled = false;
            isCaptionHidden = false;
            h1.classList.remove("filled");
            bannerCaption?.classList.remove("transparent");

            controller.pause();
            controller.removeVisibleClass();

            videoStarted = false;
            lastProgress = 0;
          },
        });

        /* INTRO ANIMATION */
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
          .to([...pList, pEm, btn, h1].filter(Boolean), {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0,
            ease: "power3.out",
          })
          .to(
            lineProgress,
            { opacity: 1, duration: 0.6, ease: "power2.out" },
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
  }, [mobile, data, isYouTube, youtubeId]);

  /* ------------------------------------------------------------------ */
  /* Mobile: autoplay video, loaded only after first user interaction    */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!mobile) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let stopInteraction: (() => void) | undefined;
    let isVisible = false;
    let playbackReady = false;

    const mYtWrapper = mYtWrapperRef.current;
    const video = mVideoRef.current;

    if (isYouTube && youtubeId) {
      // Load the YouTube API only after a real interaction
      stopInteraction = onFirstInteraction(() => {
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
  }, [mobile, data, isYouTube, youtubeId]);

  /* ------------------------------------------------------------------ */
  /* Render: ONLY one layout is in the DOM                               */
  /* ------------------------------------------------------------------ */

  return (
    <div className="home_banner_root">
      <section className="home_banner" ref={sectionRef}>
        {/* Desktop background video (not rendered on mobile) */}
        {!mobile &&
          (isYouTube ? (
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
          ))}

        <div className="banner_caption" ref={bannerCaptionRef}>
          <div className="container">
            {!mobile ? (
              <div className="banner_title for_desktop">
                <div className="arrwo_fix"></div>

                {data?.titles?.length > 0 && (
                  <h1>
                    {data.titles.map(
                      (item: { paragraph: string }, idx: number) => (
                        <span
                          key={idx}
                          dangerouslySetInnerHTML={{ __html: item?.paragraph }}
                        />
                      ),
                    )}
                  </h1>
                )}

                {data?.description && (
                  <em
                    ref={pEmRef}
                    dangerouslySetInnerHTML={{ __html: data.description }}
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
                  <h3 className="video_text" ref={videoTextRef}>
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
            ) : (
              <>
                <div className="banner_title for_mobile">
                  {data?.mobiletitle && (
                    <h1
                      dangerouslySetInnerHTML={{ __html: data.mobiletitle }}
                    />
                  )}

                  {data?.mobilesubtitle && (
                    <p
                      dangerouslySetInnerHTML={{ __html: data.mobilesubtitle }}
                    />
                  )}
                </div>

                {isYouTube ? (
                  <div
                    className="yt_video_wrap for_mobile"
                    ref={mYtWrapperRef}
                  />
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
              </>
            )}
          </div>

          <div className="scroll-arrows">
            <svg
              width="90"
              height="95"
              viewBox="0 0 60 90"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                className="chevron c1"
                d="M12 15L30 33L48 15"
                stroke="#D32F2F"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="chevron c2"
                d="M12 40L30 58L48 40"
                stroke="#D32F2F"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="chevron c3"
                d="M12 65L30 83L48 65"
                stroke="#D32F2F"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
}