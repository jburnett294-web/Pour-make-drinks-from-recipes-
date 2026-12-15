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
  shuffledTiles,
  type TogetherIngredient,
  type TogetherTarget,
} from "@/lib/together";
import { BOT_DISTRACTORS, botTarget } from "@/lib/togetherBot";
import { BarBackdrop } from "../../../game/RivalScene";
import { IngredientArt, ingredientKind } from "./TogetherBar";
import { LiveGlass } from "./TogetherGlass";
import type { TogetherBackHandler } from "./Together";

/** A tall glass with a sparkle, for the casual pour. */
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

type CasualReward = { kind: EarnKind; points: number; perfect: boolean };

/** Eight tiles: the four right ones and four wrong ones, in a new order. */
function casualTiles(target: TogetherTarget, random: () => number = Math.random): TogetherIngredient[] {
  const used = new Set(target.ingredients.map((item) => item.name.toLowerCase()));
  const extras = BOT_DISTRACTORS.filter((item) => !used.has(item.name.toLowerCase())).slice(0, 4);
  return shuffledTiles([...target.ingredients, ...extras], random);
}

/**
 * Casual pour: make drinks at your own pace. No clock, no robot and no
 * losing. Every finished drink earns points for the wallet in the profile.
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
  const [tiles, setTiles] = useState<TogetherIngredient[]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [wrongs, setWrongs] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [reward, setReward] = useState<CasualReward | null>(null);
  const [sessionPoints, setSessionPoints] = useState(0);
  const [drinksMade, setDrinksMade] = useState(0);
  const [shuffling, setShuffling] = useState(false);

  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleOut = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleIn = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewardId = useRef("");

  const colorOf = (name: string) =>
    tiles.find((tile) => tile.name === name)?.color ??
    target?.ingredients.find((item) => item.name === name)?.color ??
    "#DCEFF7";
  const glassOf = (names: string[]) => names.map((name) => ({ name, color: colorOf(name) }));
  const nextStep = nextTogetherStep(target, picks);

  function begin() {
    const next = botTarget(target?.name);
    setTarget(next);
    setTiles(casualTiles(next));
    setPicks([]);
    setWrongs(0);
    setWrong(null);
    setReward(null);
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(false);
    rewardId.current = newEventId("casual");
  }

  // A tap, right or wrong, is the only thing that moves the tiles.
  function shuffleNow() {
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(true);
    shuffleOut.current = setTimeout(() => {
      setTiles((current) => shuffledTiles(current));
      shuffleIn.current = setTimeout(() => setShuffling(false), 260);
    }, 160);
  }

  useEffect(
    () => () => {
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
      if (shuffleOut.current) clearTimeout(shuffleOut.current);
      if (shuffleIn.current) clearTimeout(shuffleIn.current);
    },
    [],
  );

  /* The recipe fixes the build order. A wrong tap only shakes the tile: there is
     no clock and no penalty here. The fourth right tap finishes the drink. */
  function pick(tile: TogetherIngredient) {
    if (!target || reward) return;
    shuffleNow();
    const next = target.ingredients[picks.length];
    if (next && next.name === tile.name) {
      const nextPicks = [...picks, tile.name];
      setPicks(nextPicks);
      if (nextPicks.length === target.ingredients.length) {
        const kind = casualKind(wrongs);
        const earned = pointsFor(kind);
        setReward({ kind, points: earned, perfect: wrongs === 0 });
        setSessionPoints((total) => total + earned);
        setDrinksMade((total) => total + 1);
        onEarnPoints?.(kind, rewardId.current);
      }
      return;
    }
    setWrongs((total) => total + 1);
    setWrong(tile.name);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 1100);
  }

  // Pour the glass out and start the four picks again. Nothing is lost.
  function emptyGlass() {
    if (reward) return;
    setPicks([]);
    setWrong(null);
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(false);
  }

  // Back leaves the casual table for the Pour Together menu. Nothing is at stake.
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
        <span className="together-live on" title="No clock and no rival">
          <i aria-hidden="true" />
          Casual
        </span>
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
            <h2>Casual pour</h2>
            <p>Make drinks at your own pace. No robot, no clock, no competition.</p>
          </div>
          <button type="button" className="together-primary" onClick={begin}>
            Start pouring
          </button>
          <p className="together-note">
            Every finished drink earns {POINTS.casual} points. No wrong taps adds{" "}
            {POINTS["casual-perfect"] - POINTS.casual} bonus points. Spend points on community recipes.
          </p>
        </div>
      ) : (
        <>
          <div className="together-race-head">
            <div>
              <p className="together-eyebrow">Make this drink</p>
              <h2>{target.name}</h2>
              <span className="together-glass-name">{target.glass}</span>
            </div>
            <div className="together-timer together-casual-points" aria-live="polite">
              <strong>{sessionPoints}</strong>
              <small>Points this session</small>
            </div>
          </div>

          <div className="together-live-glasses together-live-solo">
            <LiveGlass
              glass={target.glass}
              picks={glassOf(picks)}
              name="You"
              note={picks.length === target.ingredients.length ? "Served" : `${picks.length} of ${target.ingredients.length}`}
              active
              onEmpty={!reward && picks.length > 0 ? emptyGlass : undefined}
            />
          </div>

          {reward ? (
            <div className="together-result win together-casual-win" role="status">
              <p className="together-eyebrow">Drink served</p>
              <h2>{target.name} is ready!</h2>
              <p className="together-times">
                {reward.perfect
                  ? "Clean pour: every tap was right."
                  : `You made ${drinksMade} ${drinksMade === 1 ? "drink" : "drinks"} so far.`}
              </p>
              <p className="together-points-earned">
                +{reward.points} points
                {reward.perfect ? <span> · perfect pour!</span> : null}
              </p>
              <p className="together-note">
                {sessionPoints} points earned this session. They are in the Earnings section of your profile.
              </p>
              <button type="button" className="together-primary" onClick={begin}>
                Pour another
              </button>
              <button type="button" className="together-secondary together-result-back" onClick={onExit}>
                Back to Pour Together
              </button>
            </div>
          ) : (
            <>
              <ol className="together-recipe" aria-label="Build the drink in this order">
                {target.ingredients.map((item, step) => {
                  const done = picks[step] === item.name;
                  const next = !done && item.name === nextStep;
                  return (
                    <li key={item.name} className={done ? "done" : next ? "next" : undefined}>
                      <span className="together-step" aria-hidden="true">
                        {step + 1}
                      </span>
                      <span
                        className="together-dot"
                        style={{ background: item.color }}
                        aria-hidden="true"
                      />
                      {item.name}
                      {done ? <b aria-label="added">✓</b> : null}
                      {next ? <b className="together-next">Next</b> : null}
                    </li>
                  );
                })}
              </ol>
              {wrong ? (
                <p className="together-wrong" role="alert">
                  Not that one. No penalty here: take your time.
                </p>
              ) : null}
              <p className="together-pick-label">
                {shuffling ? "Shuffling…" : "Tap them in order. A tap moves the tiles."}
              </p>
              <div
                className={
                  wrong
                    ? "together-tiles shake"
                    : shuffling
                      ? "together-tiles shuffling"
                      : "together-tiles"
                }
                role="group"
                aria-label="Ingredients"
              >
                {tiles.map((tile, index) => {
                  const done = picks.includes(tile.name);
                  return (
                    <button
                      key={index}
                      type="button"
                      className={`together-tile together-tile-${ingredientKind(tile.name)}${done ? " done" : tile.name === wrong ? " bad" : ""}`}
                      onClick={() => pick(tile)}
                      disabled={done}
                    >
                      <span className="together-tile-art" aria-hidden="true">
                        <IngredientArt name={tile.name} color={tile.color} />
                      </span>
                      {tile.name}
                      {done ? <b aria-hidden="true">✓</b> : null}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

