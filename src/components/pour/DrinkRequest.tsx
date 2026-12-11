import { useEffect, useMemo, useRef, useState } from "react";
import { Lock } from "lucide-react";

import type { AssistantMode } from "@/lib/advanced-assistant";
import type { PlannedDrink } from "@/lib/drink-builder";
import { MIXOLOGY_PROMPTS, type MixologyAnswer } from "@/lib/mixology-assistant";
import { suggestFor, type SpellSuggestion } from "@/lib/spellcheck";

type Props = {
  value: string;
  labels: readonly string[];
  answer: MixologyAnswer | null;
  mode: AssistantMode;
  onModeChange: (mode: AssistantMode) => void;
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  busy?: boolean;
  onChange: (value: string) => void;
  onAsk: (text?: string) => void;
  onPour: (plan: PlannedDrink) => void;
};

/**
 * The Mixology Assistant box, with the ingredient spell helper.
 * The answer sits under the box, so the next step is always in view.
 */
export function DrinkRequest({
  value,
  labels,
  answer,
  mode,
  onModeChange,
  isSubscriber,
  onRequestSubscription,
  busy = false,
  onChange,
  onAsk,
  onPour,
}: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const replyRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; at: number; maxDy: number; collapsed: boolean } | null>(null);
  const [caret, setCaret] = useState(0);

  const suggestions = useMemo(() => suggestFor(value, caret, labels, 1), [value, caret, labels]);
  const suggestion = suggestions[0];

  // A new answer comes into view, so the pour button is never lost below the phone.
  useEffect(() => {
    if (!answer) return;
    const timer = window.setTimeout(() => replyRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }), 80);
    return () => window.clearTimeout(timer);
  }, [answer]);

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

  const usePrompt = (prompt: string) => {
    if (busy) return;
    onChange(prompt);
    onAsk(prompt);
  };

  const promptChips = (label: string) => (
    <div className="custom-assistant-prompts" aria-label={label}>
      {MIXOLOGY_PROMPTS.map((prompt) => (
        <button
          key={prompt}
          type="button"
          className="custom-assistant-chip"
          disabled={busy}
          onClick={() => usePrompt(prompt)}
        >
          {prompt}
        </button>
      ))}
    </div>
  );

  return (
    <div className="custom-description-box" aria-busy={busy || undefined}>
      <label className="custom-name-label" htmlFor="custom-drink-request">
        Mixology Assistant
      </label>
      <p className="custom-assistant-intro">
        {mode === "advanced"
          ? "Advanced guide. Uses the internet to read your words better."
          : "Offline guide. Works without internet. Advanced needs internet and Pour Plus."}
      </p>
      <div className="custom-assistant-modes" role="group" aria-label="Which assistant">
        <button
          type="button"
          className="custom-assistant-mode"
          aria-pressed={mode === "offline"}
          disabled={busy}
          onClick={() => onModeChange("offline")}
        >
          Offline
        </button>
        <button
          type="button"
          className="custom-assistant-mode"
          aria-pressed={mode === "advanced"}
          aria-label={isSubscriber ? "Advanced assistant" : "Advanced assistant, Pour Plus required"}
          title={isSubscriber ? "Uses the internet." : "Uses the internet. Pour Plus required."}
          disabled={busy}
          onClick={() => {
            if (mode === "advanced") return;
            if (!isSubscriber) {
              onRequestSubscription();
              return;
            }
            onModeChange("advanced");
          }}
        >
          {isSubscriber ? null : <Lock className="custom-assistant-mode-lock" size={13} aria-hidden="true" />}
          Advanced
        </button>
      </div>
      <div className="custom-request">
        <textarea
          ref={areaRef}
          id="custom-drink-request"
          className="custom-description"
          value={value}
          maxLength={300}
          rows={2}
          aria-autocomplete="list"
          placeholder="Ask for a drink idea, or list what you have…"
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

      {!answer ? promptChips("Starter questions") : null}

      <button
        type="button"
        className="custom-build custom-assistant-ask"
        onClick={() => onAsk()}
        disabled={!value.trim() || busy}
      >
        {busy ? "Thinking…" : "Ask the assistant"}
      </button>

      {answer ? (
        <div className="custom-assistant-reply" ref={replyRef}>
          <span className={mode === "advanced" ? "custom-assistant-mode-badge advanced" : "custom-assistant-mode-badge"}>
            {mode === "advanced" ? "Advanced · online" : "Offline · no internet"}
          </span>
          <p className="custom-assistant-message" aria-live="polite">
            {answer.message}
          </p>
          {answer.kind === "drink" ? (
            <>
              <div className="custom-assistant-recipe">
                <strong>{answer.plan.name}</strong>
                <span>
                  {answer.plan.method === "shake" ? "Shaken" : "Stirred"} · {answer.plan.glass}
                </span>
              </div>
              <div className="custom-assistant-tags" aria-label="Ingredients in this drink">
                {answer.plan.pours
                  .filter((pour) => pour.category !== "ice")
                  .map((pour) => (
                    <span key={pour.id}>{pour.label}</span>
                  ))}
              </div>
              <button
                type="button"
                className="buy custom-assistant-pour"
                onClick={() => onPour(answer.plan)}
              >
                Pour this drink
              </button>
              <details className="custom-assistant-more">
                <summary>How to make it</summary>
                <ol className="custom-assistant-steps">
                  {answer.plan.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
                <p className="custom-assistant-note">{answer.note}</p>
              </details>
            </>
          ) : null}
          {promptChips("More ideas")}
        </div>
      ) : null}
    </div>
  );
}
