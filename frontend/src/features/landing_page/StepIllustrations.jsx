export function StepCheckZoneDiagram() {
  return (
    <svg
      viewBox="0 0 280 108"
      fill="none"
      className="h-28 w-full"
      aria-hidden="true"
    >
      <rect width="280" height="108" fill="#FAF8F3" />
      <g stroke="#E2DDD2" strokeWidth="1">
        <line x1="0" y1="27" x2="280" y2="27" strokeDasharray="3 5" />
        <line x1="0" y1="54" x2="280" y2="54" strokeDasharray="3 5" />
        <line x1="0" y1="81" x2="280" y2="81" strokeDasharray="3 5" />
        <line x1="140" y1="0" x2="140" y2="108" strokeDasharray="3 5" />
      </g>
      {/* Cincin zona kontur */}
      <ellipse cx="140" cy="66" rx="88" ry="26" fill="#B45309" fillOpacity="0.08" stroke="#B45309" strokeWidth="1.4" strokeDasharray="5 4" />
      <ellipse cx="140" cy="66" rx="56" ry="17" fill="#C81E1E" fillOpacity="0.10" stroke="#C81E1E" strokeWidth="1.6" />
      <ellipse cx="140" cy="66" rx="22" ry="7" fill="#15803D" fillOpacity="0.16" stroke="#15803D" strokeWidth="1.5" />
      {/* Pin lokasi warga */}
      <path
        d="M140 62C140 62 156 46 156 32C156 23.2 148.8 16 140 16C131.2 16 124 23.2 124 32C124 46 140 62 140 62Z"
        fill="#161513"
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <circle cx="140" cy="32" r="5.5" fill="#15803D" />
      <rect x="184" y="18" width="78" height="22" rx="6" fill="#FFFFFF" stroke="#E2DDD2" />
      <text x="194" y="33" fill="#161513" fontFamily="monospace" fontSize="10" fontWeight="600">
        ZONA PVMBG
      </text>
    </svg>
  );
}

export function StepSaveOfflineDiagram() {
  return (
    <svg
      viewBox="0 0 280 108"
      fill="none"
      className="h-28 w-full"
      aria-hidden="true"
    >
      <rect width="280" height="108" fill="#FAF8F3" />
      {/* Gelombang Wi-Fi kiri */}
      <path d="M40 42C52 31 68 31 80 42" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M47 50C55 43 65 43 73 50" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="60" cy="59" r="3" fill="#15803D" />
      {/* Kartu paket < 2 MB */}
      <rect x="92" y="32" width="66" height="44" rx="8" fill="#FFFFFF" stroke="#161513" strokeWidth="1.6" />
      <rect x="99" y="41" width="28" height="4" rx="2" fill="#15803D" />
      <text x="99" y="61" fill="#161513" fontFamily="monospace" fontSize="11" fontWeight="700">
        &lt; 2 MB
      </text>
      {/* Panah masuk ponsel */}
      <path d="M164 54H186" stroke="#161513" strokeWidth="2" strokeLinecap="round" />
      <path d="M180 48L187 54L180 60" stroke="#161513" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Ponsel penyimpan */}
      <rect x="194" y="16" width="44" height="76" rx="9" fill="#161513" />
      <rect x="199" y="24" width="34" height="58" rx="4" fill="#FFFFFF" />
      <path d="M216 39L206 43.5V51.5C206 58 210.3 62.5 216 64.5C221.7 62.5 226 58 226 51.5V43.5L216 39Z" fill="#15803D" fillOpacity="0.18" stroke="#15803D" strokeWidth="1.8" />
      <path d="M211.5 52L214.5 55L221 48.5" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StepReadyOfflineDiagram() {
  return (
    <svg
      viewBox="0 0 280 108"
      fill="none"
      className="h-28 w-full"
      aria-hidden="true"
    >
      <rect width="280" height="108" fill="#FAF8F3" />
      {/* Kartu gelap OLED mini di tengah */}
      <rect x="34" y="16" width="212" height="76" rx="10" fill="#141513" stroke="#383B35" strokeWidth="1.5" />
      {/* Kompas menyala */}
      <circle cx="80" cy="54" r="24" fill="#000000" stroke="#383B35" strokeWidth="1.6" />
      <text x="77" y="39" fill="#F5F5F2" fontFamily="monospace" fontSize="8" fontWeight="700">
        U
      </text>
      <polygon points="80,38 86,54 80,51 74,54" fill="#FF3B30" />
      <polygon points="80,70 85,54 80,57 75,54" fill="#C7C7BE" />
      <circle cx="80" cy="54" r="2.5" fill="#F5F5F2" />
      {/* Bar aksi & SMS 2G */}
      <rect x="118" y="30" width="52" height="16" rx="4" fill="#FF3B30" />
      <text x="128" y="41" fill="#FFFFFF" fontFamily="sans-serif" fontSize="9" fontWeight="700">
        SIAGA
      </text>
      <rect x="176" y="30" width="54" height="16" rx="4" fill="#22C55E" fillOpacity="0.18" stroke="#22C55E" strokeWidth="1" />
      <text x="184" y="41" fill="#22C55E" fontFamily="monospace" fontSize="9" fontWeight="700">
        SMS 2G
      </text>
      <rect x="118" y="54" width="112" height="8" rx="4" fill="#2B2E28" />
      <rect x="118" y="68" width="84" height="8" rx="4" fill="#FFD60A" fillOpacity="0.85" />
    </svg>
  );
}
