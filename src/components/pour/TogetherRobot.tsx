import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { newEventId, POINTS, type EarnKind } from "@/lib/points";
import {
  formatRaceTime,
  nextTogetherStep,
  shuffledTiles,
  TOGETHER_PENALTY_MS,
  type TogetherIngredient,
  type TogetherTarget,
} from "@/lib/together";
import { BOT_NAME, botPicksAt, botPlan, botTarget, botTiles, type BotPlan } from "@/lib/togetherBot";
import { BarBackdrop } from "../../../game/RivalScene";
import { IngredientArt, ingredientKind } from "./TogetherBar";
import { LiveGlass } from "./TogetherGlass";
import type { TogetherBackHandler } from "./Together";

/** A simple robot head for the solo race. */
export function RobotIcon({ size = 40 }: { size?: number }) {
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
      <path d="M12 7V4.5" />
      <circle cx="12" cy="3.4" r="1.1" />
      <rect x="4" y="7" width="16" height="11" rx="3.4" />
      <path d="M4 11H2.4M20 11h1.6" />
      <circle cx="9" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <path d="M9 15.2h6" />
      <path d="M7 18v2M17 18v2" />
    </svg>
  );
}

/**
 * The solo race against the robot. The robot and the clock run on this phone,
 * so the game works with no second player and no signal. The two-phone race
 * stays on the server.
 */
export function TogetherRobot({
  onExit,
  backRef,
  onEarnPoints,
}: {
  onExit: () => void;
  backRef?: { current: TogetherBackHandler } | undefined;
  onEarnPoints?: ((kind: EarnKind, eventId: string) => void) | undefined;
}) {
  const [target, setTarget] = useState<TogetherTarget | null>(null);
  const [plan, setPlan] = useState<BotPlan | null>(null);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [tiles, setTiles] = useState<TogetherIngredient[]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [wrongs, setWrongs] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [myServed, setMyServed] = useState<number | null>(null);
  const [forfeited, setForfeited] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleOut = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shuffleIn = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One reward id and one award per race, so a rerender never pays twice.
  const raceId = useRef("");
  const awardedRace = useRef("");

  const counting = Boolean(startAt && now < startAt);
  const elapsed = startAt ? Math.max(0, now - startAt) : 0;
  const racing = Boolean(startAt && plan && now >= startAt && myServed === null && !forfeited);
  const botPicks = plan ? botPicksAt(plan, elapsed) : [];
  const botServed = plan && startAt && !forfeited && elapsed >= plan.serveAt ? plan.finishMs : null;
  // The first glass to finish ends the race: the other player loses at once.
  const raceOver = forfeited || myServed !== null || botServed !== null;
  const won = !forfeited && myServed !== null;
  const liveTime = elapsed + wrongs * TOGETHER_PENALTY_MS;

  const colorOf = (name: string) =>
    tiles.find((tile) => tile.name === name)?.color ??
    target?.ingredients.find((item) => item.name === name)?.color ??
    "#DCEFF7";
  const glassOf = (names: string[]) => names.map((name) => ({ name, color: colorOf(name) }));
  const nextStep = nextTogetherStep(target, picks);

  function begin() {
    const nextTarget = botTarget(target?.name);
    setTarget(nextTarget);
    setPlan(botPlan(nextTarget));
    setTiles(botTiles(nextTarget));
    setPicks([]);
    setWrongs(0);
    setWrong(null);
    setMyServed(null);
    setForfeited(false);
    setConfirmQuit(false);
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(false);
    setNow(Date.now());
    setStartAt(Date.now() + 1200);
    raceId.current = newEventId("robot");
  }

  // A finished race pays once: the win reward, or the finish reward when Roby
  // serves first. Leaving early pays nothing.
  useEffect(() => {
    if (!startAt || !raceOver || !raceId.current) return;
    if (awardedRace.current === raceId.current) return;
    awardedRace.current = raceId.current;
    if (won) onEarnPoints?.("robot-win", raceId.current);
    else if (!forfeited) onEarnPoints?.("robot-loss", raceId.current);
  }, [startAt, raceOver, won, forfeited, onEarnPoints]);

  // The screen clock ticks. Both times are read from this phone's clock.
  useEffect(() => {
    if (!startAt || raceOver) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [startAt, raceOver]);

  // A tap, right or wrong, is the only thing that moves the tiles: no clock-driven shuffle.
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

  // The recipe fixes the build order. Only the next missing ingredient counts, so
  // the first tap must be step 1, then step 2, and so on. The fourth ends the race.
  function pick(tile: TogetherIngredient) {
    if (!target || !plan || !racing || !startAt) return;
    // The robot already served, so the race is over.
    if (Date.now() - startAt >= plan.serveAt) return;
    // Every tap, right or wrong, gets a fresh order.
    shuffleNow();
    const next = target.ingredients[picks.length];
    if (next && next.name === tile.name) {
      const nextPicks = [...picks, tile.name];
      setPicks(nextPicks);
      if (nextPicks.length === target.ingredients.length) {
        // A full glass serves itself, so there is no extra button to tap.
        setMyServed(Math.round(Math.max(0, Date.now() - startAt) + wrongs * TOGETHER_PENALTY_MS));
      }
      return;
    }
    setWrongs((count) => count + 1);
    setWrong(tile.name);
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 1100);
  }

  // Pour the glass out and pick again. The clock and the penalties keep running,
  // so the retry is fair to the robot.
  function emptyGlass() {
    if (!racing) return;
    setPicks([]);
    setWrong(null);
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(false);
  }

  function quitRace() {
    setConfirmQuit(false);
    setForfeited(true);
    if (shuffleOut.current) clearTimeout(shuffleOut.current);
    if (shuffleIn.current) clearTimeout(shuffleIn.current);
    setShuffling(false);
  }

  const back = () => {
    // A back step closes an open confirm first, like the Keep racing button.
    if (confirmQuit) {
      setConfirmQuit(false);
      return;
    }
    if (startAt && !raceOver) {
      setConfirmQuit(true);
      return;
    }
    onExit();
  };
  // The phone's back step and the browser's back step both ask the race, so a
  // live race never drops on a swipe.
  if (backRef) {
    backRef.current = {
      step: back,
      interceptHistoryBack: () => Boolean(startAt && !raceOver),
      // The robot race has no server room; the parent closes the whole game on dismiss.
      dismiss: () => {},
    };
  }

  return (
    <section className="together-screen together-bar" aria-labelledby="together-solo-title">
      <header className="together-heading">
        <button type="button" className="together-back" onClick={back} aria-label="Back to Pour Together">
          ←
        </button>
        <div>
          <p>Pour</p>
          <h1 id="together-solo-title">Pour Together</h1>
        </div>
        <span className="together-live on" title="The robot plays on this phone">
          <i aria-hidden="true" />
          Solo
        </span>
      </header>

      {!startAt ? (
        <div className="together-enter">
          <div className="together-hero">
            <svg className="together-bar-hero-bg" viewBox="0 0 360 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <BarBackdrop />
            </svg>
            <span className="together-hero-icon">
              <RobotIcon size={40} />
            </span>
            <h2>Race the robot</h2>
            <p>One glass, four ingredients, one robot. Beat its time to win.</p>
          </div>
          <button type="button" className="together-primary" onClick={begin}>
            Start the race
          </button>
          <p className="together-note">
            The robot runs on this phone. No second player and no signal are needed.
          </p>
        </div>
      ) : (
        <>
          <div className="together-race-head">
            <div>
              <p className="together-eyebrow">Make this drink</p>
              <h2>{target?.name}</h2>
              <span className="together-glass-name">{target?.glass}</span>
            </div>
            <div
              className={counting ? "together-timer waiting" : "together-timer"}
              aria-live="polite"
            >
              <strong>
                {myServed !== null
                  ? formatRaceTime(myServed)
                  : counting
                    ? `${Math.ceil(((startAt ?? 0) - now) / 1000)}`
                    : raceOver
                      ? "—"
                      : formatRaceTime(liveTime)}
              </strong>
              <small>{counting ? "Get ready" : raceOver ? "Race over" : "Your time"}</small>
            </div>
          </div>

          <div className="together-live-glasses">
            <LiveGlass
              glass={target?.glass ?? "Highball glass"}
              picks={glassOf(picks)}
              name="You"
              note={myServed !== null ? `Served · ${formatRaceTime(myServed)}` : `${picks.length} of 4`}
              active
              onEmpty={racing && picks.length > 0 ? emptyGlass : undefined}
            />
            <LiveGlass
              glass={target?.glass ?? "Highball glass"}
              picks={glassOf(botPicks)}
              name={BOT_NAME}
              note={
                botServed !== null
                  ? `Served · ${formatRaceTime(botServed)}`
                  : `${botPicks.length} of 4`
              }
              active={false}
            />
          </div>

          {raceOver ? (
            <div className={won ? "together-result win" : "together-result"} role="status">
              <p className="together-eyebrow">Race over</p>
              <h2>{won ? "You win!" : `${BOT_NAME} wins`}</h2>
              {forfeited ? (
                <p className="together-times">
                  You left the race. {BOT_NAME} wins by default.
                </p>
              ) : (
                <p className="together-times">
                  {won ? "You" : BOT_NAME}{" "}
                  <strong>{formatRaceTime(won ? myServed : plan?.finishMs ?? null)}</strong>
                  <span>·</span> finished first
                </p>
              )}
              {forfeited ? (
                <p className="together-points-earned none">No points for an early exit</p>
              ) : (
                <p className="together-points-earned">
                  +{won ? POINTS["robot-win"] : POINTS["robot-loss"]} points
                </p>
              )}
              <button type="button" className="together-primary" onClick={begin}>
                Race again
              </button>
              <button type="button" className="together-secondary together-result-back" onClick={onExit}>
                Back to Pour Together
              </button>
            </div>
          ) : counting ? (
            <p className="together-ready">Ready… the tiles start moving on “go”.</p>
          ) : (
            <>
              <ol className="together-recipe" aria-label="Build the drink in this order">
                {target?.ingredients.map((item, step) => {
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
                  Wrong ingredient! +{(TOGETHER_PENALTY_MS / 1000).toFixed(1)} s
                </p>
              ) : null}
              <p className="together-pick-label">
                {shuffling ? "Shuffling…" : "Tap them in order. A tap moves the tiles."}
              </p>
              <div
                className={
                  wrong ? "together-tiles shake" : shuffling ? "together-tiles shuffling" : "together-tiles"
                }
                role="group"
                aria-label="Ingredients"
              >
                {tiles.map((tile, index) => {
                  const done = picks.includes(tile.name);
                  return (
                    <button
                      // The button stays in place and the name moves through it,
                      // so a fast tap is never lost between two shuffles.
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

      {confirmQuit
        ? createPortal(
            <div
              className="together-scrim"
              role="dialog"
              aria-modal="true"
              aria-labelledby="robot-backout-title"
            >
              <div className="together-confirm">
                <h2 id="robot-backout-title">Back out?</h2>
                <p>
                  If you leave now, {BOT_NAME} wins by default.
                </p>
                <div className="together-confirm-actions">
                  <button
                    type="button"
                    className="together-secondary"
                    onClick={() => setConfirmQuit(false)}
                  >
                    Keep racing
                  </button>
                  <button type="button" className="together-primary" onClick={quitRace}>
                    Back out
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
