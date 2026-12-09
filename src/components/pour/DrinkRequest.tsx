import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { suggestFor, type SpellSuggestion } from "@/lib/spellcheck";

type Props = {
  value: string;
  labels: readonly string[];
  onChange: (value: string) => void;
  onBuild: () => void;
};

/**
 * The sentence box, with the ingredient spell helper.
 * The suggestion sits at the caret; a tap or a swipe right puts it in.
 */
export function DrinkRequest({ value, labels, onChange, onBuild }: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const chipRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number; at: number; maxDy: number; collapsed: boolean } | null>(null);
  const [caret, setCaret] = useState(0);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  const suggestions = useMemo(() => suggestFor(value, caret, labels, 1), [value, caret, labels]);
  const suggestion = suggestions[0];

  const syncCaret = () => {
    const area = areaRef.current;
    if (!area) return;
    const next = area.selectionStart ?? 0;
    setCaret((current) => (current === next ? current : next));
  };

  // Read where the caret sits in the mirrored text, so the chip lands at it.
  useLayoutEffect(() => {
    const area = areaRef.current;
    const marker = markerRef.current;
    const chip = chipRef.current;
    if (!area || !marker || !chip) return;
    const left = Math.max(2, Math.min(marker.offsetLeft + 6, area.clientWidth - chip.offsetWidth - 2));
    const top = Math.max(2, marker.offsetTop - area.scrollTop);
    setPos((current) => (current.left === left && current.top === top ? current : { left, top }));
  }, [suggestion, value, caret]);

  const accept = (pick: SpellSuggestion) => {
    const next = value.slice(0, pick.start) + pick.text + value.slice(pick.end);
    onChange(next);
    const nextCaret = pick.start + pick.text.length;
    setCaret(nextCaret);
    const area = areaRef.current;
    if (area) {
      area.focus();
      window.requestAnimationFrame?.(() => area.setSelectionRange(nextCaret, nextCaret));
    }
  };

  return (
    <div className="custom-description-box">
      <label className="custom-name-label" htmlFor="custom-drink-request">
        Tell me what you have
      </label>
      <div className="custom-request">
        <textarea
          ref={areaRef}
          id="custom-drink-request"
          className="custom-description"
          value={value}
          maxLength={300}
          rows={2}
          aria-autocomplete="list"
          placeholder="e.g. I have strawberries, limes, tequila and mango juice. What can I make?"
          onChange={(event) => {
            onChange(event.target.value);
            setCaret(event.target.selectionStart ?? event.target.value.length);
          }}
          onSelect={syncCaret}
          onClick={syncCaret}
          onKeyUp={syncCaret}
          onScroll={syncCaret}
          onPointerDown={(event) => {
            const area = event.currentTarget;
            swipe.current = {
              x: event.clientX,
              y: event.clientY,
              at: Date.now(),
              maxDy: 0,
              // A word is only replaced when no text was selected to start with.
              collapsed: area.selectionStart === area.selectionEnd,
            };
          }}
          onPointerMove={(event) => {
            const start = swipe.current;
            if (start) start.maxDy = Math.max(start.maxDy, Math.abs(event.clientY - start.y));
          }}
          onPointerUp={(event) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start || !suggestion) return;
            const area = event.currentTarget;
            const dx = event.clientX - start.x;
            const ms = Date.now() - start.at;
            const level = Math.max(start.maxDy, Math.abs(event.clientY - start.y)) <= 16;
            // A deliberate flick: over 100px right, level, quick, and no text selected
            // while it runs. A slow drag that selects text fails these tests.
            if (dx < 100 || !level || ms < 80 || ms > 350) return;
            if (!start.collapsed || area.selectionStart !== area.selectionEnd) return;
            accept(suggestion);
          }}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        />
        {/* An invisible copy of the text, used only to place the chip at the caret. */}
        <div className="custom-description custom-request-mirror" aria-hidden="true">
          {value.slice(0, caret)}
          <span ref={markerRef} />
        </div>
        {suggestion ? (
          <button
            ref={chipRef}
            type="button"
            className="custom-spell"
            style={{ left: pos.left, top: pos.top }}
            title="Swipe right or tap to use this word"
            aria-label={`Use the suggestion ${suggestion.text}`}
            onClick={() => accept(suggestion)}
          >
            {suggestion.text}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        className="custom-build"
        onClick={onBuild}
        disabled={!value.trim()}
      >
        Build my drink
      </button>
    </div>
  );
}
