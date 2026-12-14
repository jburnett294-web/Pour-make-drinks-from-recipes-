import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { BookmarkPlus, Check, Dices, Sparkles } from "lucide-react";

import { PORTION_CATEGORIES } from "@/lib/drink-rules";
import { ThemeSelect } from "@/components/pour/ThemeSelect";
import type { MixologyAnswer } from "@/lib/assistant-types";

type Props = {
  value: string;
  answer: MixologyAnswer | null;
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  busy?: boolean;
  advancedOffline?: boolean;
  /** Shows the Empty glass button once the assistant has filled the glass. */
  showEmptyGlass: boolean;
  onChange: (value: string) => void;
  onAsk: (text?: string) => void;
  /** Empties the glass the assistant filled. */
  onEmpty: () => void;
  /** Shows the short undo after a reset. */
  showUndo: boolean;
  /** Puts back what the last reset cleared. */
  onUndo: () => void;
  /** Shows the save picker once the reply has filled the glass. */
  canSave?: boolean;
  /** The category the drink on the card was saved to, if it is already saved. */
  savedCategory?: string | null;
  /** The categories the drink can join: the reader's own, then the built-in ones. */
  saveCategories?: Array<{ id: string; label: string; custom?: boolean }>;
  /** Saves the drink on the card to the chosen category. */
  onSave?: (categoryId: string) => void;
  onCancel?: () => void;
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

// The surprise button asks for one of these, so a random tap always has a drink in mind.
const RANDOM_REQUESTS = [
  "A tall, fizzy pineapple and lime soda with crushed ice",
  "Something bright and bitter with grapefruit and rosemary",
  "A creamy alcohol-free piña colada in a hurricane glass",
  "A small, strong espresso martini style drink",
  "A spicy mango margarita in a coupe",
  "A low-sugar cucumber mint cooler in a highball",
  "A warm spiced apple drink for a cold night",
  "A sweet strawberry milk punch for a party",
  "Something smoky with mezcal, lime, and a chili rim",
  "A light gin and tonic with elderflower and cucumber",
  "A tropical rum punch in a tiki mug",
  "A dessert drink with chocolate, coffee, and cream",
  "A crisp whiskey highball with lemon peel",
  "A sparkling berry spritz, low in sugar",
  "A creamy coconut and vanilla mocktail in a coupe",
  "Something herbal and refreshing with basil and lime",
  "A big jug of peach iced tea for a crowd",
  "A sour cherry vodka fizz",
  "A cozy chamomile and honey cooler",
  "A bold negroni-style drink, stirred",
] as const;

/**
 * The overhauled AI Drink Studio.
 * Supports any drink description, cup-size scaling, flavor/style modes,
 * proportion visualization, and conversational one-tap tweaks.
 */
export function DrinkRequest({
  value,
  answer,
  isSubscriber,
  onRequestSubscription,
  busy = false,
  advancedOffline = false,
  showEmptyGlass,
  showUndo,
  onChange,
  onAsk,
  onEmpty,
  onUndo,
  canSave = false,
  savedCategory = null,
  saveCategories = [],
  onSave,
  onCancel,
}: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  // Kept for the textarea element itself. Empty glass does not move the cursor into it.
  const replyRef = useRef<HTMLDivElement>(null);
  const [saveCategoryId, setSaveCategoryId] = useState("");

  // Keep the latest generated drink card comfortably visible on mobile screens.
  useEffect(() => {
    if (!answer) return;
    const timer = window.setTimeout(
      () => replyRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }),
      80,
    );
    return () => window.clearTimeout(timer);
  }, [answer]);

  // A category you removed is no longer a place to save the drink.
  useEffect(() => {
    if (saveCategoryId && !saveCategories.some((category) => category.id === saveCategoryId)) {
      setSaveCategoryId("");
    }
  }, [saveCategories, saveCategoryId]);

  const applyPrompt = (prompt: string) => {
    if (busy) return;
    onChange(prompt);
    onAsk(prompt);
  };

  // A tweak joins the request the person already typed, so their words stay.
  const addTweak = (tweak: string) => {
    if (busy) return;
    const typed = value.trim();
    const next = typed ? `${typed}, ${tweak}` : tweak;
    onChange(next);
    onAsk(next);
  };

  // Surprise me: pick an idea, show it in the box, and ask for it at once.
  const surpriseDrink = () => {
    if (busy) return;
    const pool = RANDOM_REQUESTS.filter((idea) => idea !== value.trim());
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_REQUESTS[0];
    onChange(pick);
    onAsk(pick);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (value.trim() && !busy) onAsk(value);
    }
  };

  const drinkAnswer = answer?.kind === "drink" ? answer : null;
  const liquidPours = drinkAnswer
    ? drinkAnswer.plan.pours.filter(
        (pour) => !PORTION_CATEGORIES.has(pour.category) && pour.category !== "ice",
      )
    : [];
  const totalLiquid = liquidPours.reduce((sum, pour) => sum + pour.amount, 0);

  const tweakSuggestions = drinkAnswer ? (drinkAnswer.followUps ?? []).slice(0, 3) : [];

  return (
    <div className="custom-description-box ai-studio" aria-busy={busy || undefined}>
      <div className="ai-studio-head">
        <label className="custom-name-label" htmlFor="custom-drink-request">
          Mixology Assistant
        </label>
        <div className="ai-studio-head-actions">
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

      <p className="custom-assistant-intro">Describe any drink. Add a size, flavor, or mood.</p>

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
      </div>

      {/* The buttons sit under the box, so the hint text uses the full width. */}
      <div className="ai-request-tools">
        <button
          type="button"
          className="ai-tool-btn ai-tool-icon"
          onClick={surpriseDrink}
          disabled={busy}
          aria-label="Random drink"
          title="Random drink"
        >
          <Dices size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ai-tool-btn"
          onClick={() => onAsk(value)}
          disabled={!value.trim() || busy}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>Pour</span>
        </button>
      </div>

      {showEmptyGlass || showUndo || (busy && onCancel) ? (
        <div className="ai-submit-row">
          {showEmptyGlass ? (
            <button
              type="button"
              className="custom-build custom-assistant-empty ai-empty-btn"
              onClick={onEmpty}
            >
              Empty glass
            </button>
          ) : null}
          {showUndo && !showEmptyGlass ? (
            <button
              type="button"
              className="custom-build ai-undo-btn"
              onClick={onUndo}
            >
              Undo
            </button>
          ) : null}
          {busy && onCancel ? (
            <button type="button" className="ai-cancel-btn" onClick={onCancel}>
              Cancel
            </button>
          ) : null}
        </div>
      ) : null}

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

              {canSave && onSave && saveCategories.length ? (
                savedCategory ? (
                  <p className="ai-save-all saved ai-save-done" role="status">
                    <Check size={16} aria-hidden="true" />
                    <span>Saved to {savedCategory}</span>
                  </p>
                ) : (
                  <div className="ai-save-row">
                    <ThemeSelect
                      label="Save to a category"
                      value={saveCategoryId}
                      placeholder="Category"
                      groups={[
                        ...(saveCategories.some((category) => category.custom)
                          ? [
                              {
                                label: "Your categories",
                                options: saveCategories
                                  .filter((category) => category.custom)
                                  .map((category) => ({ value: category.id, label: category.label })),
                              },
                            ]
                          : []),
                        {
                          label: "Built-in categories",
                          options: saveCategories
                            .filter((category) => !category.custom)
                            .map((category) => ({ value: category.id, label: category.label })),
                        },
                      ]}
                      onChange={setSaveCategoryId}
                    />
                    <button
                      type="button"
                      className="ai-save-all"
                      disabled={!saveCategoryId}
                      onClick={() => saveCategoryId && onSave(saveCategoryId)}
                    >
                      <BookmarkPlus size={16} aria-hidden="true" />
                      <span>Save</span>
                    </button>
                  </div>
                )
              ) : null}

              {tweakSuggestions.length ? (
                <div className="ai-tweaks-block">
                  <p className="ai-tweaks-label">Tweak this drink</p>
                  <div className="custom-assistant-prompts" aria-label="Tweak this drink">
                    {tweakSuggestions.map((tweak) => (
                      <button
                        key={tweak}
                        type="button"
                        className="custom-assistant-chip"
                        onClick={() => addTweak(tweak)}
                      >
                        {tweak}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <details className="custom-assistant-more">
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

    </div>
  );
}
