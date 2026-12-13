function HazardShapeGlyph({ level }) {
  if (level === "awas") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M3.8 1H8.2L11 3.8V8.2L8.2 11H3.8L1 8.2V3.8L3.8 1Z" fill="currentColor" />
      </svg>
    );
  }
  if (level === "siaga" || level === "waspada") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M6 1.2L11 10.5H1L6 1.2Z" fill="currentColor" />
      </svg>
    );
  }
  if (level === "unverified") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2.2 1.8" />
      </svg>
    );
  }
  if (level === "context") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="6" cy="6" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M6 1.2L10.5 3V6.3C10.5 8.8 8.6 10.4 6 11.1C3.4 10.4 1.5 8.8 1.5 6.3V3L6 1.2Z" fill="currentColor" />
    </svg>
  );
}

export function HazardStripeAccent({
  variant = "emergency",
  height_px = 4,
  className = ""
}) {
  const stripe_class =
    variant === "caution"
      ? "genting-hazard-stripe-caution"
      : "genting-hazard-stripe-emergency";
  const resolved_height = height_px === 6 ? "h-1.5" : "h-1";

  return (
    <div
      className={`w-full ${resolved_height} ${stripe_class} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}

export function MapScaleDivider({ label = "", scale_text = "", className = "" }) {
  return (
    <div className={`flex items-center gap-3 py-1 ${className}`.trim()}>
      {label ? (
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#59564F]">
          {label}
        </span>
      ) : null}
      <div className="relative flex flex-1 items-center" aria-hidden="true">
        <span className="h-2 w-px bg-[#CCC5B7]" />
        <span className="h-px flex-1 bg-[#E2DDD2]" />
        <span className="h-2 w-px bg-[#CCC5B7]" />
      </div>
      {scale_text ? (
        <span className="genting-tabular shrink-0 font-mono text-[11px] font-medium text-[#59564F]">
          {scale_text}
        </span>
      ) : null}
    </div>
  );
}

const BADGE_STYLE_MAP = {
  awas: "border-[#E3B4B4] bg-[#FCF2F2] text-[#B91C1C]",
  siaga: "border-[#E6CEAA] bg-[#FAF3E6] text-[#9A4206]",
  waspada: "border-[#E6CEAA] bg-[#FAF3E6] text-[#9A4206]",
  normal: "border-[#B8DBC4] bg-[#EFF7F2] text-[#14532D]",
  unverified: "border-dashed border-[#0B6E8A] bg-[#FCF9F2] text-[#141413]",
  context: "border-[#DDD5C5] bg-[#F4EFE4] text-[#0B6E8A]"
};

const DEFAULT_BADGE_LABEL = {
  awas: "AWAS",
  siaga: "SIAGA",
  waspada: "WASPADA",
  normal: "AMAN",
  unverified: "LAPORAN WARGA",
  context: "DATA TAMBAHAN"
};

export function HazardStatusBadge({
  level = "normal",
  label = "",
  compact = false,
  className = ""
}) {
  const safe_level = BADGE_STYLE_MAP[level] ? level : "normal";
  const resolved_label = label || DEFAULT_BADGE_LABEL[safe_level];
  const size_classes = compact
    ? "px-2 py-0.5 text-[11px] gap-1"
    : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold ${size_classes} ${BADGE_STYLE_MAP[safe_level]} ${className}`.trim()}
    >
      <HazardShapeGlyph level={safe_level} />
      <span>{resolved_label}</span>
    </span>
  );
}

const BUTTON_VARIANT_MAP = {
  primary_emergency:
    "border-[#C81E1E] bg-[#C81E1E] text-[#FFFFFF] hover:bg-[#A61717]",
  primary_safe:
    "border-[#15803D] bg-[#15803D] text-[#FFFFFF] hover:bg-[#116932]",
  secondary_instrument:
    "border-[#D6CEBE] bg-[#FCF9F2] text-[#141413] hover:border-[#ABA08B] hover:bg-[#F4EFE4]",
  ghost_precision:
    "border-[#DDD5C5] bg-[#F4EFE4] text-[#141413] hover:border-[#C5BA9F] hover:bg-[#EAE2D3]"
};

const BUTTON_SIZE_MAP = {
  md: "min-h-[44px] px-5 py-2.5 gap-2 text-sm",
  lg: "min-h-[48px] px-6 py-3.5 gap-2.5 text-sm sm:text-base",
  emergency: "min-h-[56px] px-6 py-3.5 gap-2.5 text-base"
};

export function TactileButton({
  variant = "secondary_instrument",
  size = "md",
  icon_left = null,
  icon_right = null,
  show_notch = false,
  type = "button",
  disabled = false,
  onClick,
  className = "",
  children,
  ...rest_props
}) {
  const variant_class =
    BUTTON_VARIANT_MAP[variant] || BUTTON_VARIANT_MAP.secondary_instrument;
  const size_class = BUTTON_SIZE_MAP[size] || BUTTON_SIZE_MAP.md;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`genting-btn-tactile relative inline-flex items-center justify-center rounded-full border font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${variant_class} ${size_class} ${className}`.trim()}
      {...rest_props}
    >
      {show_notch ? (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current opacity-45"
        />
      ) : null}
      {icon_left ? <span className="inline-flex shrink-0">{icon_left}</span> : null}
      <span>{children}</span>
      {icon_right ? <span className="inline-flex shrink-0">{icon_right}</span> : null}
    </button>
  );
}

const CARD_TONE_BAR = {
  awas: "bg-[#C81E1E]",
  siaga: "bg-[#D97706]",
  waspada: "bg-[#D97706]",
  aman: "bg-[#15803D]",
  context: "bg-[#0B6E8A]",
  neutral: "bg-[#8C8375]"
};

const CARD_PADDING_MAP = {
  compact: "p-4 sm:p-5",
  normal: "p-5 sm:p-6",
  none: "p-0"
};

function CardContourMotif() {
  return (
    <svg
      viewBox="0 0 180 110"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-28 w-44 opacity-70"
    >
      <path
        d="M52 -8C74 28 118 46 184 36"
        stroke="#E7DFD0"
        strokeWidth="1.2"
      />
      <path
        d="M84 -8C104 20 140 34 186 24"
        stroke="#E7DFD0"
        strokeWidth="1.1"
      />
      <path
        d="M118 -6C134 14 158 22 186 14"
        stroke="#E7DFD0"
        strokeWidth="1"
      />
    </svg>
  );
}

export function CivicCard({
  title = "",
  subtitle = "",
  header_rail = null,
  status_tone = null,
  badge = null,
  padding = "normal",
  interactive = false,
  className = "",
  children
}) {
  const tone_bar_class = status_tone ? CARD_TONE_BAR[status_tone] || "" : "";
  const pad_class = CARD_PADDING_MAP[padding] || CARD_PADDING_MAP.normal;
  const interactive_class = interactive ? "genting-card-interactive" : "";
  const has_header = Boolean(title || subtitle || badge || header_rail);

  return (
    <section
      className={`genting-surface-card relative overflow-hidden rounded-3xl text-[#141413] ${interactive_class} ${className}`.trim()}
    >
      {tone_bar_class ? (
        <div aria-hidden="true" className={`h-1.5 w-full ${tone_bar_class}`} />
      ) : null}
      <CardContourMotif />
      <div className={`relative z-10 ${pad_class}`}>
        {has_header ? (
          <div
            className={`flex items-start justify-between gap-3 ${
              children ? "mb-4 border-b border-[#E7DFD0] pb-3.5" : ""
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              {badge ? <div>{badge}</div> : null}
              {title ? (
                <h2 className="text-base font-bold leading-snug tracking-tight text-[#141413]">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="genting-pretty text-sm leading-relaxed text-[#59564F]">
                  {subtitle}
                </p>
              ) : null}
            </div>
            {header_rail ? <div className="shrink-0">{header_rail}</div> : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function SceneryHeaderBanner({
  title,
  subtitle = "",
  banner_src = "/assets/hero_scenery_brush.webp",
  meta_right = null,
  className = "",
  children = null
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl border border-[#E4E0D6] bg-[#FAF8F4] ${className}`.trim()}
    >
      <img
        src={banner_src}
        alt=""
        aria-hidden="true"
        width={1600}
        height={440}
        className="genting-ambient-drift pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />
      <div className="relative z-10 bg-gradient-to-r from-[#F4F1EA]/95 via-[#F4F1EA]/65 to-[#F4F1EA]/15 px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl space-y-1">
            <h1 className="genting-balance text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="genting-pretty text-sm text-[#3D3A34]">{subtitle}</p>
            ) : null}
          </div>
          {meta_right ? <div className="shrink-0">{meta_right}</div> : null}
        </div>
        {children ? <div className="mt-4">{children}</div> : null}
      </div>
    </section>
  );
}

const RAIL_COLOR_MAP = {
  awas: "bg-[#C81E1E]",
  siaga: "bg-[#B45309]",
  waspada: "bg-[#B45309]",
  aman: "bg-[#15803D]",
  context: "bg-[#0B6E8A]",
  neutral: "bg-[#59564F]"
};

export function ListRowRail({
  status_tone = "neutral",
  icon = null,
  title,
  subtitle = "",
  meta_right = null,
  onClick = null,
  stagger_index = 0,
  className = ""
}) {
  const rail_color = RAIL_COLOR_MAP[status_tone] || RAIL_COLOR_MAP.neutral;
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick || undefined}
      style={{ "--stagger-index": stagger_index }}
      className={`genting-stagger-item group relative flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] py-3 pl-4 pr-3.5 text-left transition-colors duration-150 ${
        onClick
          ? "genting-btn-tactile hover:border-[#C5BA9F] hover:bg-[#F4EFE4]"
          : ""
      } ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${rail_color}`}
      />
      {icon ? (
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFD7C8] bg-[#F4EFE4] text-[#141413]">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-[#141413]">{title}</div>
        {subtitle ? (
          <div className="truncate text-xs text-[#59564F]">{subtitle}</div>
        ) : null}
      </div>
      {meta_right ? <div className="shrink-0 text-right">{meta_right}</div> : null}
    </Tag>
  );
}
