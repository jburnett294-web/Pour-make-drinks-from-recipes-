import { useMemo, useRef, useState } from "react";

import { suggestFor, type SpellSuggestion } from "@/lib/spellcheck";

type Props = {
  value: string;
  labels: readonly string[];
  onChange: (value: string) => void;
  onBuild: () => void;
};

/**
 * The sentence box, with the ingredient spell helper.
 * The suggestion sits in a row under the box, so it stays in view on a phone.
 * A tap or a swipe right puts it in.
 */
export function DrinkRequest({ value, labels, onChange, onBuild }: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const swipe = useRef<{ x: number; y: number; at: number; maxDy: number; collapsed: boolean } | null>(null);
  const [caret, setCaret] = useState(0);

  const suggestions = useMemo(() => suggestFor(value, caret, labels, 1), [value, caret, labels]);
  const suggestion = suggestions[0];

  const syncCaret = () => {
    const area = areaRef.current;
    if (!area) return;
    const next = area.selectionStart ?? 0;
    setCaret((current) => (current === next ? current : next));
  };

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
        {suggestion ? (
          <div className="custom-spell-row">
            <span className="custom-spell-label">Did you mean</span>
            <button
              type="button"
              className="custom-spell"
              title="Swipe right or tap to use this word"
              aria-label={`Use the suggestion ${suggestion.text}`}
              onClick={() => accept(suggestion)}
            >
              {suggestion.text}
            </button>
          </div>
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
