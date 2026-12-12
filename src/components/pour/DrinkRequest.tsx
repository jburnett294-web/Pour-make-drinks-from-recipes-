import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { RotateCcw, Sparkles, X } from "lucide-react";

import type { PlannedDrink } from "@/lib/drink-builder";
import { PORTION_CATEGORIES } from "@/lib/drink-rules";
import {
  CUP_SIZE_OPTIONS,
  MIXOLOGY_MODES,
  MIXOLOGY_PROMPTS_BY_MODE,
  UNIVERSAL_TWEAKS,
  type AssistantCupPreference,
  type AssistantMode,
  type DrinkCharacter,
  type MixologyAnswer,
} from "@/lib/assistant-types";

export type RecentAiDrink = {
  id: string;
  answer: Extract<MixologyAnswer, { kind: "drink" }>;
};

type Props = {
  value: string;
  answer: MixologyAnswer | null;
  mode: AssistantMode;
  preferredGlass: AssistantCupPreference;
  recentDrinks: RecentAiDrink[];
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  busy?: boolean;
  advancedOffline?: boolean;
  onModeChange: (mode: AssistantMode) => void;
  onPreferredGlassChange: (glass: AssistantCupPreference) => void;
  onChange: (value: string) => void;
  onAsk: (text?: string) => void;
  onCancel?: () => void;
  onPour: (plan: PlannedDrink, character?: DrinkCharacter) => void;
  onSelectRecent?: (recent: RecentAiDrink) => void;
};

function formatPourMeasure(amount: number, category: string): string {
  if (PORTION_CATEGORIES.has(category)) {
    const count = Math.max(1, Math.round(amount));
    if (category === "bitters") return `${count} ${count === 1 ? "dash" : "dashes"}`;
    if (category === "seasonings") return `${count} ${count === 1 ? "pinch" : "pinches"}`;
    return `${count} ${count === 1 ? "garnish" : "garnishes"}`;
  }
  if (category === "ice") {
    const whole = Math.floor(amount);
    const half = amount - whole >= 0.5;
    const label = half ? (whole === 0 ? "½" : `${whole}½`) : `${whole}`;
    return `${label} ${amount > 1 ? "cups" : "cup"}`;
  }
  return `${Number.isInteger(amount) ? amount : amount.toFixed(1)} oz`;
}

/**
 * The overhauled AI Drink Studio.
 * Supports any drink description, cup-size scaling, flavor/style modes,
 * proportion visualization, and conversational one-tap tweaks.
 */
export function DrinkRequest({
  value,
  answer,
  mode,
  preferredGlass,
  recentDrinks,
  isSubscriber,
  onRequestSubscription,
  busy = false,
  advancedOffline = false,
  onModeChange,
  onPreferredGlassChange,
  onChange,
  onAsk,
  onCancel,
  onPour,
  onSelectRecent,
}: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const replyRef = useRef<HTMLDivElement>(null);
  const [cupOpen, setCupOpen] = useState(false);

  // Keep the latest generated drink card comfortably visible on mobile screens.
  useEffect(() => {
    if (!answer) return;
    const timer = window.setTimeout(
      () => replyRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }),
      80,
    );
    return () => window.clearTimeout(timer);
  }, [answer]);

  const activeModeMeta = MIXOLOGY_MODES.find((entry) => entry.id === mode) ?? MIXOLOGY_MODES[0]!;
  const activeCupMeta =
    CUP_SIZE_OPTIONS.find((entry) => entry.id === preferredGlass) ?? CUP_SIZE_OPTIONS[0]!;
  const starterPrompts = MIXOLOGY_PROMPTS_BY_MODE[mode] ?? MIXOLOGY_PROMPTS_BY_MODE.any;

  const applyPrompt = (prompt: string) => {
    if (busy) return;
    onChange(prompt);
    onAsk(prompt);
  };

  const surprisePrompt = () => {
    if (busy) return;
    const pool = starterPrompts;
    const currentIdx = pool.indexOf(value.trim());
    const next = pool[(currentIdx + 1) % pool.length] ?? pool[0]!;
    applyPrompt(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (value.trim() && !busy) onAsk();
    }
  };

  const drinkAnswer = answer?.kind === "drink" ? answer : null;
  const liquidPours = drinkAnswer
    ? drinkAnswer.plan.pours.filter(
        (pour) => !PORTION_CATEGORIES.has(pour.category) && pour.category !== "ice",
      )
    : [];
  const totalLiquid = liquidPours.reduce((sum, pour) => sum + pour.amount, 0);

  const tweakSuggestions = drinkAnswer
    ? Array.from(
        new Set([
          ...(drinkAnswer.followUps ?? []),
          ...UNIVERSAL_TWEAKS.filter(
            (tweak) =>
              !(mode === "zero-proof" && tweak === "Make it zero-proof") &&
              !(drinkAnswer.plan.glass === "Glass jug" && tweak === "Scale to a glass jug"),
          ),
        ]),
      ).slice(0, 4)
    : [];

  return (
    <div className="custom-description-box ai-studio" aria-busy={busy || undefined}>
      <div className="ai-studio-head">
        <label className="custom-name-label" htmlFor="custom-drink-request">
          Mixology Assistant
        </label>
        <div className="ai-studio-head-actions">
          <button
            type="button"
            className="ai-studio-cup-toggle"
            aria-expanded={cupOpen}
            onClick={() => setCupOpen((open) => !open)}
          >
            {activeCupMeta.short} · {activeCupMeta.ozLabel}
          </button>
          {!isSubscriber ? (
            <button
              type="button"
              className="ai-studio-unlock-link"
              onClick={onRequestSubscription}
            >
              Pour Plus
            </button>
          ) : null}
        </div>
      </div>

      <p className="custom-assistant-intro">
        {activeModeMeta.hint} Describe flavor, ingredients, or cup size (even a big 196 oz jug).
      </p>

      <div className="ai-mode-strip" role="group" aria-label="Drink style">
        {MIXOLOGY_MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={mode === item.id ? "ai-mode-btn on" : "ai-mode-btn"}
            aria-pressed={mode === item.id}
            disabled={busy}
            onClick={() => onModeChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {cupOpen ? (
        <div className="ai-cup-picker" role="group" aria-label="Cup size">
          {CUP_SIZE_OPTIONS.map((cup) => (
            <button
              key={cup.id}
              type="button"
              className={preferredGlass === cup.id ? "ai-cup-btn on" : "ai-cup-btn"}
              aria-pressed={preferredGlass === cup.id}
              disabled={busy}
              onClick={() => {
                onPreferredGlassChange(cup.id);
                setCupOpen(false);
              }}
            >
              <span>{cup.short}</span>
              <small>{cup.ozLabel}</small>
            </button>
          ))}
        </div>
      ) : null}

      <div className="custom-request ai-request-wrap">
        <textarea
          ref={areaRef}
          id="custom-drink-request"
          className="custom-description ai-request-input"
          value={value}
          maxLength={600}
          rows={3}
          placeholder="Ask for a drink idea, flavor, ingredients, or cup size…"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="ai-request-tools">
          <button
            type="button"
            className="ai-tool-btn"
            onClick={surprisePrompt}
            disabled={busy}
            title="Try a curated drink prompt"
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Idea</span>
          </button>
          {value.trim() ? (
            <button
              type="button"
              className="ai-tool-btn"
              aria-label="Clear prompt"
              disabled={busy}
              onClick={() => {
                onChange("");
                areaRef.current?.focus();
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {!answer && !busy ? (
        <div className="custom-assistant-prompts" aria-label="Starter questions">
          {starterPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="custom-assistant-chip"
              onClick={() => applyPrompt(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      <div className="ai-submit-row">
        <button
          type="button"
          className="custom-build custom-assistant-ask"
          onClick={() => onAsk()}
          disabled={!value.trim() || busy}
        >
          {busy ? "Crafting your drink…" : "Ask the assistant"}
        </button>
        {busy && onCancel ? (
          <button type="button" className="ai-cancel-btn" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>

      {busy ? (
        <div className="ai-loading-card" aria-live="polite">
          <div className="ai-loading-bar" />
          <p>Balancing flavors, proportions, and glass size…</p>
        </div>
      ) : null}

      {answer && !busy ? (
        <div className="custom-assistant-reply ai-reply-card" ref={replyRef}>
          {advancedOffline ? (
            <p className="ai-reply-offline">Assistant offline · Try again shortly</p>
          ) : null}

          <p className="custom-assistant-message" aria-live="polite">
            {answer.message}
          </p>

          {answer.kind === "question" && answer.suggestions?.length ? (
            <div className="custom-assistant-prompts" aria-label="Try these ideas">
              {answer.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="custom-assistant-chip"
                  onClick={() => applyPrompt(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : null}

          {drinkAnswer ? (
            <>
              <div className="ai-drink-header">
                <strong className="ai-drink-title">{drinkAnswer.plan.name}</strong>
                <p className="ai-drink-meta">
                  {drinkAnswer.plan.method === "shake" ? "Shaken" : "Stirred"} · {drinkAnswer.plan.glass} ·{" "}
                  {Number.isInteger(drinkAnswer.plan.totalOz)
                    ? drinkAnswer.plan.totalOz
                    : drinkAnswer.plan.totalOz.toFixed(1)}{" "}
                  oz
                </p>
              </div>

              {drinkAnswer.tastingNotes?.length ? (
                <p className="ai-tasting-line">{drinkAnswer.tastingNotes.join(" · ")}</p>
              ) : null}

              {totalLiquid > 0 ? (
                <div className="ai-ratio-bar" aria-hidden="true">
                  {liquidPours.map((pour) => (
                    <span
                      key={`bar-${pour.id}`}
                      style={{
                        width: `${Math.max(4, (pour.amount / totalLiquid) * 100)}%`,
                        background: pour.color,
                      }}
                    />
                  ))}
                </div>
              ) : null}

              <ul className="ai-ingredient-grid" aria-label="Ingredients in this drink">
                {drinkAnswer.plan.pours.map((pour) => (
                  <li key={pour.id} className="ai-ingredient-row">
                    <i className="ai-ingredient-dot" style={{ background: pour.color }} aria-hidden="true" />
                    <span className="ai-ingredient-name">{pour.label}</span>
                    <b className="ai-ingredient-amt">{formatPourMeasure(pour.amount, pour.category)}</b>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className="buy custom-assistant-pour"
                onClick={() => onPour(drinkAnswer.plan, drinkAnswer.character)}
              >
                Pour this drink
              </button>

              {tweakSuggestions.length ? (
                <div className="ai-tweaks-block">
                  <p className="ai-tweaks-label">Tweak this drink</p>
                  <div className="custom-assistant-prompts" aria-label="Tweak this drink">
                    {tweakSuggestions.map((tweak) => (
                      <button
                        key={tweak}
                        type="button"
                        className="custom-assistant-chip"
                        onClick={() => applyPrompt(tweak)}
                      >
                        {tweak}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <details className="custom-assistant-more" open>
                <summary>How to make it</summary>
                <ol className="custom-assistant-steps">
                  {drinkAnswer.plan.steps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
                <p className="custom-assistant-note">{drinkAnswer.note}</p>
              </details>
            </>
          ) : null}
        </div>
      ) : null}

      {recentDrinks.length > 1 && onSelectRecent ? (
        <div className="ai-recent-block">
          <p className="ai-tweaks-label">Recent creations</p>
          <div className="ai-recent-list" role="group" aria-label="Recent AI drinks">
            {recentDrinks.map((entry) => {
              const active = drinkAnswer?.plan.name === entry.answer.plan.name;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={active ? "ai-recent-item on" : "ai-recent-item"}
                  onClick={() => onSelectRecent(entry)}
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>{entry.answer.plan.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
