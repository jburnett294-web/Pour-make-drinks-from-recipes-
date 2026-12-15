import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type ThemeSelectGroup = {
  label?: string;
  options: Array<{ value: string; label: string }>;
};

type Props = {
  /** The name a screen reader reads, such as "Ingredient type". */
  label: string;
  value: string;
  /** The words on the button before a choice is made. */
  placeholder?: string;
  groups: ThemeSelectGroup[];
  className?: string;
  onChange: (value: string) => void;
};

type Placement = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number | undefined;
  bottom?: number | undefined;
};

/**
 * A picker that draws its own list.
 * A phone draws a native select window in grey, so this keeps the app look.
 * The list sits in a portal, so no card or window can cut it off.
 */
export function ThemeSelect({
  label,
  value,
  placeholder,
  groups,
  className,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const current = groups
    .flatMap((group) => group.options)
    .find((option) => option.value === value);

  // Keep the list by its button, and open upward when the screen ends below.
  useLayoutEffect(() => {
    if (!open) return;
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const edge = 8;
    const gap = 6;
    const roomBelow = window.innerHeight - rect.bottom - edge - gap;
    const roomAbove = rect.top - edge - gap;
    const up = roomBelow < 240 && roomAbove > roomBelow;
    const width = Math.min(Math.max(rect.width, 200), window.innerWidth - edge * 2, 300);
    const left = Math.min(Math.max(edge, rect.right - width), window.innerWidth - width - edge);
    setPlacement({
      left,
      width,
      maxHeight: Math.max(140, Math.min(up ? roomAbove : roomBelow, 320)),
      top: up ? undefined : rect.bottom + gap,
      bottom: up ? window.innerHeight - rect.top + gap : undefined,
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const inside = (target: EventTarget | null) =>
      target instanceof Node &&
      (Boolean(wrapRef.current?.contains(target)) || Boolean(panelRef.current?.contains(target)));
    const onPointerDown = (event: PointerEvent) => {
      if (!inside(event.target)) setOpen(false);
    };
    // A scroll moves the button away, so the list closes instead of floating free.
    const onScroll = (event: Event) => {
      if (inside(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const moveFocus = (step: number) => {
    const options = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>("[role='option']") ?? [],
    );
    if (!options.length) return;
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      index < 0
        ? step > 0
          ? 0
          : options.length - 1
        : (index + step + options.length) % options.length;
    options[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      moveFocus(event.key === "ArrowDown" ? 1 : -1);
    }
  };

  // Stay inside the app shell, so the theme tokens and fonts still apply.
  const portalTarget =
    typeof document === "undefined"
      ? null
      : (wrapRef.current?.closest(".pour") ?? document.body);

  return (
    <div
      className={`theme-select${className ? ` ${className}` : ""}`}
      ref={wrapRef}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        ref={buttonRef}
        className="theme-select-btn"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
      >
        <span>{current?.label ?? placeholder ?? ""}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open && portalTarget
        ? createPortal(
            <div
              className="theme-select-panel"
              ref={panelRef}
              role="listbox"
              id={listId}
              aria-label={label}
              onKeyDown={onKeyDown}
              style={{
                left: placement?.left,
                width: placement?.width,
                maxHeight: placement?.maxHeight,
                top: placement?.top,
                bottom: placement?.bottom,
                visibility: placement ? "visible" : "hidden",
              }}
            >
              {groups.map((group, groupIndex) => (
                <div
                  key={group.label ?? `group-${groupIndex}`}
                  className="theme-select-group"
                  role="group"
                  aria-label={group.label}
                >
                  {group.label ? <p className="theme-select-group-label">{group.label}</p> : null}
                  {group.options.map((option) => {
                    const selected = option.value === value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        tabIndex={-1}
                        className={`theme-select-option${selected ? " on" : ""}`}
                        onClick={() => choose(option.value)}
                      >
                        <span>{option.label}</span>
                        <span className="theme-select-radio" aria-hidden="true">
                          {selected ? <Check size={12} strokeWidth={3} /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>,
            portalTarget,
          )
        : null}
    </div>
  );
}
