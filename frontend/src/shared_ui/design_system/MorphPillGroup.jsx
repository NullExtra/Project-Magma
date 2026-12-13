import { useCallback, useLayoutEffect, useRef, useState } from "react";

const SIZE_CLASSES = {
  sm: "min-h-[36px] px-3.5 py-1 text-xs gap-1.5",
  md: "min-h-[38px] px-3.5 py-1.5 text-sm gap-1.5"
};

export function MorphPillGroup({
  options = [],
  active_id,
  on_select,
  aria_label = "Pilihan",
  role_mode = "tablist",
  size = "sm",
  tray_class = "inline-flex flex-wrap items-center gap-1 rounded-full border border-[#E4E0D6] bg-[#F4F1EA] p-1",
  indicator_class = "bg-[#141413] shadow-sm",
  active_text_class = "text-[#FFFFFF]",
  idle_text_class = "text-[#59564F] hover:text-[#141413]",
  button_class = ""
}) {
  const container_ref = useRef(null);
  const button_refs = useRef(new Map());
  const has_animated_ref = useRef(false);
  const [pill_rect, set_pill_rect] = useState(null);

  const measure_active_pill = useCallback(() => {
    const active_el = button_refs.current.get(active_id);
    if (!active_el) {
      set_pill_rect(null);
      return;
    }
    set_pill_rect({
      left: active_el.offsetLeft,
      top: active_el.offsetTop,
      width: active_el.offsetWidth,
      height: active_el.offsetHeight,
      animate: has_animated_ref.current
    });
    has_animated_ref.current = true;
  }, [active_id]);

  useLayoutEffect(() => {
    measure_active_pill();
    const container_el = container_ref.current;
    if (!container_el || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => measure_active_pill());
    observer.observe(container_el);
    return () => observer.disconnect();
  }, [measure_active_pill, options.length]);

  const size_cls = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const is_tablist = role_mode === "tablist";

  return (
    <div
      ref={container_ref}
      role={role_mode}
      aria-label={aria_label}
      className={`relative ${tray_class}`.trim()}
    >
      {pill_rect ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 rounded-full ${
            pill_rect.animate ? "genting-morph-indicator" : ""
          } ${indicator_class}`.trim()}
          style={{
            width: `${pill_rect.width}px`,
            height: `${pill_rect.height}px`,
            transform: `translate3d(${pill_rect.left}px, ${pill_rect.top}px, 0)`
          }}
        />
      ) : null}

      {options.map((item) => {
        const is_active = item.id === active_id;
        const IconComponent = item.icon_component || null;

        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) button_refs.current.set(item.id, el);
              else button_refs.current.delete(item.id);
            }}
            type="button"
            role={is_tablist ? "tab" : undefined}
            aria-selected={is_tablist ? is_active : undefined}
            aria-current={!is_tablist && is_active ? "page" : undefined}
            aria-pressed={!is_tablist ? is_active : undefined}
            disabled={Boolean(item.disabled)}
            onClick={() => on_select(item.id)}
            className={`genting-btn-tactile relative z-10 inline-flex shrink-0 items-center justify-center rounded-full font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${size_cls} ${
              is_active ? active_text_class : idle_text_class
            } ${button_class}`.trim()}
          >
            {IconComponent ? (
              <IconComponent
                size={size === "md" ? 15 : 14}
                className={is_active ? active_text_class : "text-[#59564F]"}
              />
            ) : null}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
