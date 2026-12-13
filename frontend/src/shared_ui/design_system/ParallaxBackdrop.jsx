import { useEffect, useRef } from "react";

export function ParallaxBackdrop() {
  const sky_ref = useRef(null);
  const brush_ref = useRef(null);
  const mid_ridge_ref = useRef(null);
  const near_ridge_ref = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const reduced_motion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (reduced_motion) return undefined;

    let raf_id = 0;

    const update_layers = () => {
      raf_id = 0;
      const scroll_y = window.scrollY || window.pageYOffset || 0;

      if (sky_ref.current) {
        const y = Math.max(-44, -scroll_y * 0.04);
        sky_ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
      if (brush_ref.current) {
        const y = Math.max(-96, -scroll_y * 0.09);
        brush_ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
      if (mid_ridge_ref.current) {
        const y = Math.max(-150, -scroll_y * 0.16);
        mid_ridge_ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
      if (near_ridge_ref.current) {
        const y = Math.max(-210, -scroll_y * 0.24);
        near_ridge_ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }
    };

    const handle_scroll = () => {
      if (raf_id) return;
      raf_id = window.requestAnimationFrame(update_layers);
    };

    update_layers();
    window.addEventListener("scroll", handle_scroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handle_scroll);
      if (raf_id) {
        window.cancelAnimationFrame(raf_id);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden bg-[#F4F1EA]"
    >
      {/* Lapisan 1: Langit fajar & garis kontur topografi tipis */}
      <div
        ref={sky_ref}
        className="absolute inset-x-0 top-0 h-[112%] will-change-transform"
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          fill="none"
        >
          <defs>
            <radialGradient id="genting_parallax_sun" cx="82%" cy="16%" r="36%">
              <stop offset="0%" stopColor="#EED7B4" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#F2E4CE" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F4F1EA" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="1440" height="900" fill="url(#genting_parallax_sun)" />
          <path
            d="M-60 190 Q 320 120 740 185 T 1500 135"
            stroke="#DDD4C2"
            strokeWidth="1.4"
            strokeOpacity="0.7"
          />
          <path
            d="M-40 275 Q 400 205 820 265 T 1520 220"
            stroke="#DDD4C2"
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />
          <path
            d="M-40 365 Q 350 315 760 365 T 1520 315"
            stroke="#DDD4C2"
            strokeWidth="1.1"
            strokeOpacity="0.45"
          />
        </svg>
      </div>

      {/* Lapisan 2: Kanvas gunung sapuan kuas jarak jauh */}
      <div
        ref={brush_ref}
        className="absolute inset-x-0 top-0 h-[118%] will-change-transform"
      >
        <img
          src="/assets/page_backdrop_brush.webp"
          alt=""
          width={1920}
          height={1080}
          className="h-full w-full object-cover object-bottom opacity-90"
        />
      </div>

      {/* Lapisan 3: Punggungan gunung api berkabut lapisan tengah */}
      <div
        ref={mid_ridge_ref}
        className="absolute inset-x-0 bottom-[-120px] h-[52vh] min-h-[340px] will-change-transform"
      >
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <defs>
            <linearGradient id="genting_parallax_mid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D7CFC0" stopOpacity="0.52" />
              <stop offset="65%" stopColor="#9EA99C" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#8C998A" stopOpacity="0.24" />
            </linearGradient>
          </defs>
          <path
            d="M0 190 Q 220 110 430 165 T 890 120 Q 1085 68 1260 135 T 1440 155 L 1440 420 L 0 420 Z"
            fill="url(#genting_parallax_mid)"
          />
        </svg>
      </div>

      {/* Lapisan 4: Siluet bukit & hutan pinus latar depan */}
      <div
        ref={near_ridge_ref}
        className="absolute inset-x-0 bottom-[-170px] h-[44vh] min-h-[300px] opacity-[0.34] will-change-transform"
      >
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          className="h-full w-full"
          fill="none"
        >
          <path
            d="M0 175 C 180 125 320 205 540 150 C 760 95 920 180 1140 130 C 1270 100 1370 128 1440 150 L 1440 360 L 0 360 Z"
            fill="#4D5B4E"
          />
          <path
            d="M0 240 Q 360 195 720 232 T 1440 212 L 1440 360 L 0 360 Z"
            fill="#3A473B"
            fillOpacity="0.55"
          />
        </svg>
      </div>
    </div>
  );
}
