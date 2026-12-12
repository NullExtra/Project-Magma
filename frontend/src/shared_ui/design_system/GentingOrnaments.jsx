function HazardShapeGlyph({ level }) {
  if (level === "awas") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M3.8 1H8.2L11 3.8V8.2L8.2 11H3.8L1 8.2V3.8L3.8 1Z" fill="currentColor" />
      </svg>
    );
  }
  if (level === "siaga") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M6 1.2L11 10.5H1L6 1.2Z" fill="currentColor" />
      </svg>
    );
  }
  if (level === "waspada") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M6 1L11 6L6 11L1 6L6 1Z" fill="currentColor" />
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
    <div className={`flex items-center gap-2 py-1 ${className}`.trim()}>
      {label ? (
        <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.08em] text-[#3D403A]">
          {label}
        </span>
      ) : null}
      <div className="relative flex flex-1 items-center" aria-hidden="true">
        <span className="h-2.5 w-[1.5px] bg-[#9E9A8E]" />
        <span className="h-[1.5px] flex-1 bg-[#D4D0C5]" />
        <span className="h-1.5 w-[1px] bg-[#9E9A8E]" />
        <span className="h-[1.5px] flex-1 bg-[#D4D0C5]" />
        <span className="h-2.5 w-[1.5px] bg-[#9E9A8E]" />
      </div>
      {scale_text ? (
        <span className="genting-tabular shrink-0 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#3D403A]">
          {scale_text}
        </span>
      ) : null}
    </div>
  );
}

const BADGE_STYLE_MAP = {
  awas: "border-[#991515] bg-[#C81E1E] text-[#FFFFFF]",
  siaga: "border-[#A63F00] bg-[#D95300] text-[#FFFFFF]",
  waspada: "border-[#A16207] bg-[#EAB308] text-[#121311]",
  normal: "border-[#095434] bg-[#0F764A] text-[#FFFFFF]",
  unverified: "border-dashed border-[#0B6E8A] bg-[#E8F4F8] text-[#121311]",
  context: "border-[#0B6E8A] bg-[#0B6E8A] text-[#FFFFFF]"
};

const DEFAULT_BADGE_LABEL = {
  awas: "LEVEL IV • AWAS",
  siaga: "LEVEL III • SIAGA",
  waspada: "LEVEL II • WASPADA",
  normal: "LEVEL I • NORMAL",
  unverified: "LAPORAN WARGA • BELUM TERVERIFIKASI",
  context: "KONTEKS LAPANGAN"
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
      className={`inline-flex items-center rounded border-[1.5px] font-bold uppercase tracking-wide ${size_classes} ${BADGE_STYLE_MAP[safe_level]} ${className}`.trim()}
    >
      <HazardShapeGlyph level={safe_level} />
      <span>{resolved_label}</span>
    </span>
  );
}

const BUTTON_VARIANT_MAP = {
  primary_emergency:
    "border-[#991515] border-b-[#7A1010] bg-[#C81E1E] text-[#FFFFFF] hover:bg-[#B01818]",
  primary_safe:
    "border-[#095434] border-b-[#073E26] bg-[#0F764A] text-[#FFFFFF] hover:bg-[#0B613C]",
  secondary_instrument:
    "border-[#9E9A8E] border-b-[#737067] bg-[#FFFFFF] text-[#121311] hover:bg-[#EFEDE6]",
  ghost_precision:
    "border-[#D4D0C5] border-b-[#9E9A8E] bg-[#EFEDE6] text-[#121311] hover:bg-[#E4E0D4]"
};

const BUTTON_SIZE_MAP = {
  md: "min-h-[44px] px-3.5 py-2 text-sm",
  lg: "min-h-[48px] px-4 py-2.5 text-sm sm:text-base",
  emergency: "min-h-[56px] px-5 py-3 text-base tracking-wide"
};

export function TactileButton({
  variant = "secondary_instrument",
  size = "md",
  icon_left = null,
  icon_right = null,
  show_notch = true,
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
      className={`genting-btn-tactile relative inline-flex items-center justify-center gap-2 rounded-md border-[1.5px] border-b-[3px] font-bold disabled:cursor-not-allowed disabled:opacity-55 ${variant_class} ${size_class} ${className}`.trim()}
      {...rest_props}
    >
      {show_notch ? (
        <span
          aria-hidden="true"
          className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-[1px] bg-current opacity-40"
        />
      ) : null}
      {icon_left ? <span className="inline-flex shrink-0">{icon_left}</span> : null}
      <span>{children}</span>
      {icon_right ? <span className="inline-flex shrink-0">{icon_right}</span> : null}
    </button>
  );
}

const CARD_TONE_BORDER = {
  awas: "border-l-4 border-l-[#C81E1E]",
  siaga: "border-l-4 border-l-[#D95300]",
  waspada: "border-l-4 border-l-[#EAB308]",
  aman: "border-l-4 border-l-[#0F764A]",
  context: "border-l-4 border-l-[#0B6E8A]",
  neutral: "border-l-4 border-l-[#3D403A]"
};

const CARD_PADDING_MAP = {
  compact: "p-3",
  normal: "p-4",
  none: "p-0"
};

export function CivicCard({
  title = "",
  subtitle = "",
  header_rail = null,
  status_tone = null,
  badge = null,
  padding = "normal",
  className = "",
  children
}) {
  const tone_class = status_tone ? CARD_TONE_BORDER[status_tone] || "" : "";
  const pad_class = CARD_PADDING_MAP[padding] || CARD_PADDING_MAP.normal;
  const has_header = Boolean(title || subtitle || badge || header_rail);

  return (
    <section
      className={`genting-surface-card rounded-lg text-[#121311] ${tone_class} ${pad_class} ${className}`.trim()}
    >
      {has_header ? (
        <div
          className={`flex flex-wrap items-start justify-between gap-2 ${
            children ? "mb-3 border-b border-[#D4D0C5] pb-2.5" : ""
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1">
            {badge ? <div>{badge}</div> : null}
            {title ? (
              <h2 className="text-base font-extrabold tracking-tight text-[#121311]">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-xs font-medium text-[#3D403A]">{subtitle}</p>
            ) : null}
          </div>
          {header_rail ? <div className="shrink-0">{header_rail}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const RAIL_COLOR_MAP = {
  awas: "bg-[#C81E1E]",
  siaga: "bg-[#D95300]",
  waspada: "bg-[#EAB308]",
  aman: "bg-[#0F764A]",
  context: "bg-[#0B6E8A]",
  neutral: "bg-[#3D403A]"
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
      className={`genting-stagger-item group relative flex min-h-[52px] w-full items-center gap-3 rounded-md border-[1.5px] border-[#D4D0C5] bg-[#FFFFFF] py-2.5 pl-4 pr-3 text-left transition-colors duration-100 ${
        onClick ? "hover:border-[#9E9A8E] hover:bg-[#F6F5F0] active:translate-y-[1px]" : ""
      } ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-1.5 left-1.5 w-1 rounded-sm ${rail_color}`}
      />
      {icon ? (
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#D4D0C5] bg-[#F6F5F0] text-[#121311]">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold text-[#121311] group-hover:translate-x-[1px] transition-transform duration-100">
          {title}
        </div>
        {subtitle ? (
          <div className="truncate text-xs font-medium text-[#3D403A]">{subtitle}</div>
        ) : null}
      </div>
      {meta_right ? <div className="shrink-0 text-right">{meta_right}</div> : null}
    </Tag>
  );
}
