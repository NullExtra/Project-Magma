export function GentingBrandMark({
  size = 38,
  variant = "default",
  className = ""
}) {
  const is_emergency = variant === "emergency";
  const bg_id = `genting_mark_bg_${variant}`;
  const rim_id = `genting_mark_rim_${variant}`;
  const star_id = `genting_mark_star_${variant}`;
  const hill_id = `genting_mark_hill_${variant}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <defs>
        <linearGradient id={bg_id} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={is_emergency ? "#261615" : "#2B2722"} />
          <stop offset="55%" stopColor={is_emergency ? "#141010" : "#181613"} />
          <stop offset="100%" stopColor={is_emergency ? "#090909" : "#0E0E0D"} />
        </linearGradient>
        <linearGradient id={rim_id} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={is_emergency ? "#FF5A4F" : "#6B6152"} stopOpacity="0.85" />
          <stop offset="100%" stopColor={is_emergency ? "#6B221E" : "#2D2923"} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={star_id} x1="32" y1="10" x2="32" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
        <linearGradient id={hill_id} x1="16" y1="43" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>

      {/* Bingkai Squircle Obsidian */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bg_id})`} />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        stroke={`url(#${rim_id})`}
        strokeWidth="1.5"
      />

      {/* Cincin Topografi Hangat */}
      <circle
        cx="32"
        cy="34"
        r="22"
        stroke="#E8A85C"
        strokeOpacity="0.18"
        strokeWidth="1.2"
        strokeDasharray="3.5 3"
      />

      {/* Perisai Pelindung Luar */}
      <path
        d="M32 10.5L50 17.5V31.5C50 43.2 42.3 50.8 32 54.5C21.7 50.8 14 43.2 14 31.5V17.5L32 10.5Z"
        fill="#1E1C19"
        fillOpacity="0.65"
        stroke={is_emergency ? "#F3D7CE" : "#E6DEC9"}
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Bintang Kompas Pemandu di Atas Puncak */}
      <path
        d="M32 11.5L34.1 16.4L39 18.5L34.1 20.6L32 25.5L29.9 20.6L25 18.5L29.9 16.4L32 11.5Z"
        fill={`url(#${star_id})`}
      />
      <circle cx="32" cy="18.5" r="2" fill="#FFF7E6" />

      {/* Puncak Gunung Api Nusantara Dua Sisi */}
      <path
        d="M17.5 44.5L29.2 26.5H34.8L32 34L27.5 44.5H17.5Z"
        fill="#FAF6EE"
      />
      <path
        d="M34.8 26.5L46.5 44.5H27.5L32 34L34.8 26.5Z"
        fill="#3B3832"
      />
      <path
        d="M27.8 34.5L32 30.8L36.2 34.5"
        stroke="#FAF6EE"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Punggungan Kaki Bukit Aman (Hijau Evakuasi) */}
      <path
        d="M17.5 44.5C22.4 41.2 27.6 41.5 32 43.4C36.4 45.3 41.6 44.8 46.5 42.4V45.4C41.8 49 37 51.3 32 52.8C27 51.3 22.2 49 17.5 45.4V44.5Z"
        fill={`url(#${hill_id})`}
      />
      <path
        d="M20.5 44.2C24.5 42.4 28.4 42.7 32 44.2C35.8 45.8 39.8 45.6 43.8 43.8"
        stroke="#DCFCE7"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
