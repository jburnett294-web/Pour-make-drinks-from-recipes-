import { useEffect, useRef, useState } from "react";

import {
  addMistakePenalty,
  classifyPour,
  classifyServe,
  DRINK_POINTS,
  formatGameClock,
  GAME_DURATION_MS,
  MISTAKE_POINT_PENALTY,
  MISTAKE_TIME_PENALTY_MS,
  mistakeLabel,
  mistakeMessage,
  PERFECT_DRINK_BONUS,
  pointsForDrink,
  scoreAfterMistake,
  timeLeftMs,
  type MistakeKind,
} from "@/lib/game-rules";
import { newEventId } from "@/lib/points";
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
const NEXT_DRINK_MS = 900;

/**
 * Casual Pour: a 60-second score rush. Serve as many random drinks as you can.
 * Every finished drink earns points; wrong, over and under pours take time and
 * points off the round. The final score banks to the wallet when time is up.
 */
export function TogetherCasual({
  onExit,
  backRef,
  onEarnScore,
}: {
  onExit: () => void;
  backRef?: { current: TogetherBackHandler } | undefined;
  onEarnScore?: ((amount: number, eventId: string) => void) | undefined;
}) {
  const [target, setTarget] = useState<TogetherTarget | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [drinkMistakes, setDrinkMistakes] = useState(0);
  const [wrongTile, setWrongTile] = useState<string | null>(null);
  const [mistake, setMistake] = useState<MistakeKind | null>(null);
  const [served, setServed] = useState<CasualReward | null>(null);
  const [sessionPoints, setSessionPoints] = useState(0);
  const [drinksMade, setDrinksMade] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [penaltyMs, setPenaltyMs] = useState(0);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [roundId, setRoundId] = useState("");

  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awardedRound = useRef<string | null>(null);

  const colorOf = (name: string) =>
    target?.ingredients.find((item) => item.name === name)?.color ?? "#DCEFF7";
  const glassOf = (names: string[]) => names.map((name) => ({ name, color: colorOf(name) }));
  const nextStep = nextTogetherStep(target, picks);
  const parts = togetherRecipeParts(target, picks);
  const counts = togetherCounts(target);
  const total = target?.ingredients.length ?? 0;

  const roundEndsAt = startAt === null ? null : startAt + GAME_DURATION_MS;
  const remainingMs = roundEndsAt === null ? 0 : timeLeftMs(roundEndsAt, now, penaltyMs);
  const started = Boolean(target && startAt !== null);
  const finished = Boolean(started && remainingMs <= 0);
  const racing = Boolean(started && !finished && !served);

  function clearTimers() {
    if (wrongTimer.current) {
      clearTimeout(wrongTimer.current);
      wrongTimer.current = null;
    }
    if (nextTimer.current) {
      clearTimeout(nextTimer.current);
      nextTimer.current = null;
    }
  }

  function begin() {
    clearTimers();
    const at = Date.now();
    setTarget(randomTogetherTarget());
    setPicks([]);
    setDrinkMistakes(0);
    setWrongTile(null);
    setMistake(null);
    setServed(null);
    setSessionPoints(0);
    setDrinksMade(0);
    setMistakes(0);
    setPenaltyMs(0);
    setStartAt(at);
    setNow(at);
    setRoundId(newEventId("casual-round"));
    awardedRound.current = null;
  }

  function loadNext(previousName: string) {
    setTarget(randomTogetherTarget(previousName));
    setPicks([]);
    setDrinkMistakes(0);
    setWrongTile(null);
    setMistake(null);
    setServed(null);
  }

  useEffect(
    () => () => {
      clearTimers();
    },
    [],
  );

  // Tick the 60-second clock while a round is live.
  useEffect(() => {
    if (!started || finished) return;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [started, finished]);

  // The final score banks once when the clock hits zero.
  useEffect(() => {
    if (!finished || !roundId || awardedRound.current === roundId) return;
    awardedRound.current = roundId;
    clearTimers();
    setServed(null);
    setWrongTile(null);
    setMistake(null);
    onEarnScore?.(sessionPoints, roundId);
  }, [finished, roundId, sessionPoints, onEarnScore]);

  // A mistake costs points and time, dumps the glass, and keeps the same drink.
  function applyMistake(kind: MistakeKind, tileName: string | null) {
    if (!racing || !target) return;
    setMistakes((count) => count + 1);
    setDrinkMistakes((count) => count + 1);
    setSessionPoints((score) => scoreAfterMistake(score));
    setPenaltyMs((value) => addMistakePenalty(value));
    setPicks([]);
    setServed(null);
    setMistake(kind);
    setWrongTile(tileName);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => {
      wrongTimer.current = null;
      setMistake(null);
      setWrongTile(null);
    }, 1300);
  }

  /* The recipe fixes the build order. Every finished drink pays base points,
     plus a clean-pour bonus when this drink had no mistake. */
  function pick(tile: TogetherIngredient) {
    if (!racing || !target) return;
    const outcome = classifyPour(target, picks, tile.name, true);
    if (outcome !== "correct") {
      applyMistake(outcome === "overpour" ? "overpour" : "wrong", tile.name);
      return;
    }
    const nextPicks = [...picks, tile.name];
    setPicks(nextPicks);
    if (nextPicks.length >= target.ingredients.length) {
      const earned = pointsForDrink(drinkMistakes);
      setServed({ points: earned, perfect: drinkMistakes === 0, name: target.name });
      setSessionPoints((score) => score + earned);
      setDrinksMade((count) => count + 1);
      setWrongTile(null);
      setMistake(null);
      const previousName = target.name;
      if (nextTimer.current) clearTimeout(nextTimer.current);
      nextTimer.current = setTimeout(() => {
        nextTimer.current = null;
        // The round clock decides whether another drink starts.
        if (startAt !== null && timeLeftMs(startAt + GAME_DURATION_MS, Date.now(), penaltyMs) > 0) {
          loadNext(previousName);
        }
      }, NEXT_DRINK_MS);
    }
  }

  // Serving before the glass is full is an underpour.
  function serveEarly() {
    if (!racing || !target || picks.length === 0) return;
    if (classifyServe(target, picks, true) === "complete") return;
    applyMistake("underpour", null);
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
        <span className="together-live on" title="1-minute Casual Pour">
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

      {!target || startAt === null ? (
        <div className="together-enter">
          <div className="together-hero">
            <svg className="together-bar-hero-bg" viewBox="0 0 360 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <BarBackdrop />
            </svg>
            <span className="together-hero-icon">
              <CasualIcon size={40} />
            </span>
            <h2>Casual Pour</h2>
            <p>One minute. Serve as many drinks as you can and score as many points as you can.</p>
          </div>
          <button type="button" className="together-primary" onClick={begin}>
            Start pouring
          </button>
          <p className="together-note">
            60-second score rush. Every finished drink earns {DRINK_POINTS} points, with a {PERFECT_DRINK_BONUS}{" "}
            point bonus for a clean drink. Wrong ingredients, overpours and underpours cost{" "}
            {MISTAKE_TIME_PENALTY_MS / 1000} seconds and {MISTAKE_POINT_PENALTY} points.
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
              onEmpty={racing && picks.length > 0 ? serveEarly : undefined}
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
            <div className="together-casual-stats">
              <div className="together-timer together-casual-clock" aria-live="polite">
                <strong>{formatGameClock(remainingMs)}</strong>
                <small>Time left</small>
              </div>
              <div className="together-timer together-casual-points" aria-live="polite">
                <strong>{sessionPoints}</strong>
                <small>Points</small>
              </div>
            </div>
          </div>

          {finished ? (
            <div className="together-result win" role="status">
              <p className="together-eyebrow">Time&apos;s up</p>
              <h2>{sessionPoints} points</h2>
              <p className="together-times">
                {drinksMade} {drinksMade === 1 ? "drink" : "drinks"} served · {mistakes}{" "}
                {mistakes === 1 ? "mistake" : "mistakes"}
              </p>
              {sessionPoints > 0 ? (
                <p className="together-points-earned">+{sessionPoints} points</p>
              ) : null}
              <button type="button" className="together-primary" onClick={begin}>
                Play again
              </button>
              <button type="button" className="together-secondary" onClick={onExit}>
                Back to Pour Together
              </button>
            </div>
          ) : (
            <>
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
                  {mistake ? (
                    <p className="together-wrong" role="alert">
                      {mistakeMessage(mistake)}
                    </p>
                  ) : null}
                </>
              )}
              <TogetherTileBar
                picks={picks}
                wrong={wrongTile}
                onPick={pick}
                counts={counts}
                locked={Boolean(served) || !racing}
                className={mistake ? "shake" : undefined}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
