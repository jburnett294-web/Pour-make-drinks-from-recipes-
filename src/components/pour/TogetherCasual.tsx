import { useEffect, useRef, useState } from "react";

import {
  casualKind,
  newEventId,
  POINTS,
  pointsFor,
  type EarnKind,
} from "@/lib/points";
import {
  nextTogetherStep,
  randomTogetherTarget,
  togetherCounts,
  togetherRecipeParts,
  type TogetherIngredient,
  type TogetherTarget,
} from "@/lib/together";
import { BarBackdrop } from "../../../game/RivalScene";
import { TogetherTileBar } from "./TogetherBar";
import { LiveGlass } from "./TogetherGlass";
import type { TogetherBackHandler } from "./Together";

/** A tall glass with a sparkle, for the Casual Pour. */
export function CasualIcon({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3.5h12l-1.4 12.2a2.4 2.4 0 0 1-2.4 2.1h-4.4a2.4 2.4 0 0 1-2.4-2.1L6 3.5Z" />
      <path d="M12 18v2.8M8.6 20.8h6.8" />
      <path d="M8.6 9.2h6.8" />
      <path d="m18.6 6.6.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5.5-1.3Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

type CasualReward = { points: number; perfect: boolean; name: string };

/** How long a served drink stays on screen before the next drink starts. */
const NEXT_DRINK_MS = 1500;

/**
 * Casual Pour: endless random drinks at your own pace. No clock and no losing.
 * Every finished drink earns points for the wallet in the profile, then the
 * next random drink starts by itself until the player taps Quit.
 */
export function TogetherCasual({
  onExit,
  backRef,
  onEarnPoints,
}: {
  onExit: () => void;
  backRef?: { current: TogetherBackHandler } | undefined;
  onEarnPoints?: ((kind: EarnKind, eventId: string) => void) | undefined;
}) {
  const [target, setTarget] = useState<TogetherTarget | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [wrongs, setWrongs] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [served, setServed] = useState<CasualReward | null>(null);
  const [sessionPoints, setSessionPoints] = useState(0);
  const [drinksMade, setDrinksMade] = useState(0);

  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewardId = useRef("");

  const colorOf = (name: string) =>
    target?.ingredients.find((item) => item.name === name)?.color ?? "#DCEFF7";
  const glassOf = (names: string[]) => names.map((name) => ({ name, color: colorOf(name) }));
  const nextStep = nextTogetherStep(target, picks);
  const parts = togetherRecipeParts(target, picks);
  const counts = togetherCounts(target);
  const total = target?.ingredients.length ?? 0;

  function begin() {
    if (nextTimer.current) {
      clearTimeout(nextTimer.current);
      nextTimer.current = null;
    }
    setTarget(randomTogetherTarget());
    setPicks([]);
    setWrongs(0);
    setWrong(null);
    setServed(null);
    rewardId.current = newEventId("casual");
  }

  function loadNext(previousName: string) {
    setTarget(randomTogetherTarget(previousName));
    setPicks([]);
    setWrongs(0);
    setWrong(null);
    setServed(null);
    rewardId.current = newEventId("casual");
  }

  useEffect(
    () => () => {
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
      if (nextTimer.current) clearTimeout(nextTimer.current);
    },
    [],
  );

  /* The recipe fixes the build order. A wrong tap only shakes the tile: there is
     no clock and no penalty here. The last right tap serves the drink, pays the
     points, and a new random drink starts by itself. */
  function pick(tile: TogetherIngredient) {
    if (!target || served) return;
    const next = nextTogetherStep(target, picks);
    if (next && next === tile.name) {
      const nextPicks = [...picks, tile.name];
      setPicks(nextPicks);
      if (nextPicks.length >= target.ingredients.length) {
        const kind = casualKind(wrongs);
        const earned = pointsFor(kind);
        setServed({ points: earned, perfect: wrongs === 0, name: target.name });
        setSessionPoints((totalPoints) => totalPoints + earned);
        setDrinksMade((count) => count + 1);
        onEarnPoints?.(kind, rewardId.current);
        const previousName = target.name;
        if (nextTimer.current) clearTimeout(nextTimer.current);
        nextTimer.current = setTimeout(() => {
          nextTimer.current = null;
          loadNext(previousName);
        }, NEXT_DRINK_MS);
      }
      return;
    }
    setWrongs((count) => count + 1);
    setWrong(tile.name);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 1100);
  }

  // Pour the glass out and start this drink again. Nothing is lost.
  function emptyGlass() {
    if (served) return;
    setPicks([]);
    setWrong(null);
  }

  // Back and Quit both leave the casual table for the Pour Together menu.
  if (backRef) {
    backRef.current = {
      step: onExit,
      interceptHistoryBack: () => false,
      dismiss: () => {},
    };
  }

  return (
    <section className="together-screen together-casual-screen together-bar" aria-labelledby="together-casual-title">
      <header className="together-heading">
        <button type="button" className="together-back" onClick={onExit} aria-label="Back to Pour Together">
          ←
        </button>
        <div>
          <p>Pour</p>
          <h1 id="together-casual-title">Pour Together</h1>
        </div>
        <span className="together-live on" title="Endless Casual Pour">
          <i aria-hidden="true" />
          Casual
        </span>
        <button
          type="button"
          className="together-leave together-quit"
          onClick={onExit}
          aria-label="Quit Casual Pour"
        >
          Quit
        </button>
      </header>

      {!target ? (
        <div className="together-enter">
          <div className="together-hero">
            <svg className="together-bar-hero-bg" viewBox="0 0 360 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <BarBackdrop />
            </svg>
            <span className="together-hero-icon">
              <CasualIcon size={40} />
            </span>
            <h2>Casual Pour</h2>
            <p>Endless random drinks. No clock, no pressure, no competition. Quit whenever you like.</p>
          </div>
          <button type="button" className="together-primary" onClick={begin}>
            Start pouring
          </button>
          <p className="together-note">
            Every finished drink earns {POINTS.casual} points, with a {POINTS["casual-perfect"] - POINTS.casual}{" "}
            point bonus for a clean pour. A new drink starts by itself until you tap Quit.
          </p>
        </div>
      ) : (
        <>
          {/* Like the reference order: the glass sits on the bar first, then the
              order ticket, then the recipe card and the bottles. */}
          <div className="together-live-glasses together-live-solo">
            <LiveGlass
              glass={target.glass}
              picks={glassOf(picks)}
              total={total}
              name="You"
              note={picks.length >= total ? "Served" : `${picks.length} of ${total}`}
              active
              onEmpty={!served && picks.length > 0 ? emptyGlass : undefined}
            />
          </div>

          <div className="together-race-head">
            <div>
              <p className="together-eyebrow">
                Make this drink{drinksMade > 0 ? ` · ${drinksMade} served` : ""}
              </p>
              <h2>{target.name}</h2>
              <span className="together-glass-name">
                {target.glass} · {total} {total === 1 ? "pour" : "pours"}
              </span>
            </div>
            <div className="together-timer together-casual-points" aria-live="polite">
              <strong>{sessionPoints}</strong>
              <small>Points this session</small>
            </div>
          </div>

          {served ? (
            <div className="together-served" role="status" aria-live="polite">
              <p className="together-served-title">
                <span aria-hidden="true">✓</span> {served.name} is ready!
              </p>
              <p className="together-served-points">
                +{served.points} points{served.perfect ? " · perfect pour!" : ""}
              </p>
              <p className="together-served-next">Next drink coming up…</p>
            </div>
          ) : (
            <>
              <ol className="together-recipe" aria-label="Build the drink in this order">
                {parts.map((part, step) => {
                  const done = part.left === 0;
                  return (
                    <li key={part.name} className={done ? "done" : part.next ? "next" : undefined}>
                      <span className="together-step" aria-hidden="true">
                        {step + 1}
                      </span>
                      <span
                        className="together-dot"
                        style={{ background: part.color }}
                        aria-hidden="true"
                      />
                      {part.name}
                      {part.count > 1 ? (
                        <em className="together-mult">
                          {part.done > 0 && !done ? `${part.done}/${part.count}` : `×${part.count}`}
                        </em>
                      ) : null}
                      {done ? <b aria-label="added">✓</b> : null}
                      {part.next ? <b className="together-next">Next</b> : null}
                    </li>
                  );
                })}
              </ol>
              {wrong ? (
                <p className="together-wrong" role="alert">
                  Not that one. No penalty here: take your time.
                </p>
              ) : null}
            </>
          )}
          <TogetherTileBar
            picks={picks}
            wrong={wrong}
            onPick={pick}
            counts={counts}
            locked={Boolean(served)}
            className={wrong ? "shake" : undefined}
          />
        </>
      )}
    </section>
  );
}
