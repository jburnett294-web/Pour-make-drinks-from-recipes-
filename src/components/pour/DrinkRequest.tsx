import { useEffect, useRef } from "react";

import type { PlannedDrink } from "@/lib/drink-builder";
import { MIXOLOGY_PROMPTS, type MixologyAnswer } from "@/lib/assistant-types";

type Props = {
  value: string;
  answer: MixologyAnswer | null;
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  busy?: boolean;
  /** The last Advanced request failed, so the reply says the helper is offline. */
  advancedOffline?: boolean;
  onChange: (value: string) => void;
  onAsk: (text?: string) => void;
  onPour: (plan: PlannedDrink) => void;
};

/**
 * The Mixology Assistant box.
 * The answer sits under the box, so the next step is always in view.
 */
export function DrinkRequest({
  value,
  answer,
  isSubscriber,
  onRequestSubscription,
  busy = false,
  advancedOffline = false,
  onChange,
  onAsk,
  onPour,
}: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const replyRef = useRef<HTMLDivElement>(null);

  // A new answer comes into view, so the pour button is never lost below the phone.
  useEffect(() => {
    if (!answer) return;
    const timer = window.setTimeout(() => replyRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }), 80);
    return () => window.clearTimeout(timer);
  }, [answer]);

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
        {isSubscriber
          ? "Advanced guide. Uses the internet to read your words better."
          : "Advanced guide. Uses the internet to read your words better. Pour Plus required."}
      </p>
      <div className="custom-request">
        <textarea
          ref={areaRef}
          id="custom-drink-request"
          className="custom-description"
          value={value}
          maxLength={300}
          rows={2}
          placeholder="Ask for a drink idea, or list what you have…"
          onChange={(event) => onChange(event.target.value)}
        />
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
          <span className={advancedOffline ? "custom-assistant-mode-badge" : "custom-assistant-mode-badge advanced"}>
            {advancedOffline ? "Advanced · offline" : "Advanced · online"}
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
