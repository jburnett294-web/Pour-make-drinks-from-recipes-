// Speed Pour: the screen for the bar-rush playtest. The rules live in
// src/lib/speed-pour.ts; this file draws the game and runs the clock.

import { useEffect, useReducer, useRef, useState, type MouseEvent, type WheelEvent } from "react";

import "./speed-pour.css";

import {
  addMistakePenalty,
  classifyPour,
  DRINK_POINTS,
  formatGameClock,
  GAME_DURATION_MS,
  MISTAKE_POINT_PENALTY,
  MISTAKE_TIME_PENALTY_MS,
  mistakeMessage,
  PERFECT_DRINK_BONUS,
  pointsForDrink,
  scoreAfterMistake,
  timeLeftMs,
  type MistakeKind,
} from "@/lib/game-rules";
import { newEventId } from "@/lib/points";
import {
  BAR_BY_ID,
  BOT_PACE_DRINKS,
  BOT_PACE_MAX,
  BOT_PACE_START,
  GAME_GLASSES,
  barItemsIn,
  botGlassAt,
  botJustDumped,
  botPaceFromDrinks,
  defaultWin,
  formatSeconds,
  isComplete,
  makeOrderRun,
  orderPours,
  pickRivalName,
  planBotForPace,
  recipeChips,
  totalPours,
  type BarItem,
  type BotPlan,
  type GlassKey,
  type ItemId,
  type RecipeChip,
  type ShiftOrder,
  type Side,
} from "@/lib/speed-pour";
import {
  GarnishBowlArt,
  GlassSvg,
  GLASS_SHAPES,
  MixerBottleArt,
  PourerGlyph,
  SpiritBottleArt,
} from "./art";
import { loadProfileIcon, PROFILE_ICONS, ProfileIcon, type ProfileIconId } from "@/components/pour/ProfileIcons";
import { BarBackdrop, RivalScene } from "./RivalScene";

/* --------------------------------------------------------------- the rules */

type Winner = "you" | "rival";

type RoundResult = {
  orderId: string;
  name: string;
  glass: GlassKey;
  winner: Winner;
  ms: number;
  points: number;
};

type Play = {
  orders: ShiftOrder[];
  index: number;
  /** Player score in points (not drink count). */
  you: number;
  /** Rival score in points. */
  rival: number;
  youPours: ItemId[];
  dumping: boolean;
  wrongItem: ItemId | null;
  mistakeKind: MistakeKind | null;
  winner: Winner | null;
  winMs: number | null;
  /** When the current drink started. */
  startedAt: number;
  /** When the 60-second round started. */
  roundStartedAt: number;
  /** Time taken off this round by mistakes. */
  roundPenaltyMs: number;
  /** Mistakes on the current drink, for the clean-pour bonus. */
  orderMistakes: number;
  plan: BotPlan;
  /** Player pace for each of the first three rounds, in ms per pour. */
  paceSamples: number[];
  results: RoundResult[];
  /** Set when a player leaves early: the other side wins by default. */
  forfeit: Side | null;
  /** While the exit prompt is open the clock and the rival wait (the moment they stopped, in ms). */
  pausedAt: number | null;
};

type State = { phase: "intro" | "playing" | "over"; play: Play | null };

type Action =
  | { type: "start"; shift: ShiftOrder[]; plan: BotPlan; now: number }
  | { type: "intro" }
  | { type: "pour"; item: ItemId; now: number }
  | { type: "underpour"; now: number }
  | { type: "dumpDone" }
  | { type: "rivalWin" }
  | { type: "advance"; now: number; plan: BotPlan | null }
  | { type: "timeUp"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "forfeit"; side: Side };

const INITIAL: State = { phase: "intro", play: null };

function newPlay(shift: ShiftOrder[], plan: BotPlan, now: number): Play {
  return {
    orders: shift,
    index: 0,
    you: 0,
    rival: 0,
    youPours: [],
    dumping: false,
    wrongItem: null,
    mistakeKind: null,
    winner: null,
    winMs: null,
    startedAt: now,
    roundStartedAt: now,
    roundPenaltyMs: 0,
    orderMistakes: 0,
    plan,
    paceSamples: [],
    results: [],
    forfeit: null,
    pausedAt: null,
  };
}

/** The player's pace for this round, in milliseconds per pour. */
function playerPaceForRound(play: Play, order: ShiftOrder, winner: Winner, ms: number): number {
  if (winner === "you") return Math.max(1, ms) / Math.max(1, totalPours(order));
  // The rival served first: use the player's progress as a lower-bound pace.
  const done = recipeChips(order, play.youPours).reduce((sum, chip) => sum + chip.done, 0);
  if (done > 0) return Math.max(1, play.plan.serveAt) / done;
  // The player had not poured a correct item yet: treat this round as slow.
  return BOT_PACE_MAX;
}

function finishedRound(play: Play, order: ShiftOrder, winner: Winner, ms: number): Play {
  const youPoints = winner === "you" ? pointsForDrink(play.orderMistakes) : 0;
  const rivalPoints = winner === "rival" ? DRINK_POINTS : 0;
  const paceSamples =
    play.paceSamples.length >= BOT_PACE_DRINKS
      ? play.paceSamples
      : [...play.paceSamples, playerPaceForRound(play, order, winner, ms)];
  return {
    ...play,
    winner,
    winMs: ms,
    you: play.you + youPoints,
    rival: play.rival + rivalPoints,
    paceSamples,
    results: [
      ...play.results,
      {
        orderId: order.id,
        name: order.name,
        glass: order.glass,
        winner,
        ms,
        points: winner === "you" ? youPoints : rivalPoints,
      },
    ],
  };
}

/** Apply one mistake: lose points and time, keep the drink, dump the glass. */
function applySpeedMistake(play: Play, kind: MistakeKind, wrongItem: ItemId | null): Play {
  return {
    ...play,
    you: scoreAfterMistake(play.you),
    roundPenaltyMs: addMistakePenalty(play.roundPenaltyMs),
    orderMistakes: play.orderMistakes + 1,
    dumping: true,
    wrongItem,
    mistakeKind: kind,
  };
}

function reducer(state: State, action: Action): State {
  if (action.type === "start") {
    return { phase: "playing", play: newPlay(action.shift, action.plan, action.now) };
  }
  if (action.type === "intro") return INITIAL;
  const play = state.play;
  if (!play) return state;

  if (action.type === "forfeit") {
    if (state.phase !== "playing" || play.forfeit) return state;
    // Leaving before time is up gives the round to the other side.
    return {
      phase: "over",
      play: { ...play, forfeit: action.side, pausedAt: null, dumping: false, wrongItem: null, mistakeKind: null },
    };
  }

  if (action.type === "pause") {
    if (state.phase !== "playing" || play.pausedAt !== null || play.forfeit) return state;
    return { ...state, play: { ...play, pausedAt: action.now } };
  }

  if (action.type === "resume") {
    if (state.phase !== "playing" || play.pausedAt === null) return state;
    const waited = Math.max(0, action.now - play.pausedAt);
    // Push both start times forward by the wait so the clocks carry on where they stopped.
    return {
      ...state,
      play: {
        ...play,
        pausedAt: null,
        startedAt: play.startedAt + waited,
        roundStartedAt: play.roundStartedAt + waited,
      },
    };
  }

  if (action.type === "timeUp") {
    if (state.phase !== "playing" || play.pausedAt !== null) return state;
    if (timeLeftMs(play.roundStartedAt + GAME_DURATION_MS, action.now, play.roundPenaltyMs) > 0) {
      // A stale timer event never ends a live round.
      return state;
    }
    return {
      phase: "over",
      play: { ...play, dumping: false, wrongItem: null, mistakeKind: null, pausedAt: null },
    };
  }

  if (action.type === "pour") {
    if (state.phase !== "playing" || play.winner || play.dumping || play.pausedAt !== null) return state;
    const order = play.orders[play.index];
    if (!order) return state;
    const target = { ingredients: orderPours(order).map((id) => ({ name: id })) };
    const outcome = classifyPour(target, play.youPours, action.item, false);
    // A wrong item or an overpour ruins the glass and costs time and points.
    if (outcome !== "correct") {
      const next = applySpeedMistake(play, outcome === "overpour" ? "overpour" : "wrong", action.item);
      return {
        ...state,
        play: { ...next, youPours: [...play.youPours, action.item] },
      };
    }
    const nextPours = [...play.youPours, action.item];
    if (!isComplete(order, nextPours)) {
      return { ...state, play: { ...play, youPours: nextPours } };
    }
    // The glass is full. It only counts if it beat the rival's last pour.
    const elapsed = Math.max(0, action.now - play.startedAt);
    const youFirst = elapsed < play.plan.serveAt;
    const winner: Winner = youFirst ? "you" : "rival";
    const ms = youFirst ? elapsed : play.plan.serveAt;
    return { phase: "playing", play: finishedRound({ ...play, youPours: nextPours }, order, winner, ms) };
  }

  if (action.type === "underpour") {
    if (state.phase !== "playing" || play.winner || play.dumping || play.pausedAt !== null) return state;
    if (play.youPours.length === 0) return state;
    return { ...state, play: applySpeedMistake(play, "underpour", null) };
  }

  if (action.type === "dumpDone") {
    if (!play.dumping || play.pausedAt !== null) return state;
    if (play.winner) return { ...state, play: { ...play, dumping: false, wrongItem: null, mistakeKind: null } };
    return {
      ...state,
      play: { ...play, dumping: false, wrongItem: null, mistakeKind: null, youPours: [] },
    };
  }

  if (action.type === "rivalWin") {
    if (state.phase !== "playing" || play.winner || play.pausedAt !== null) return state;
    const order = play.orders[play.index];
    if (!order) return state;
    return { phase: "playing", play: finishedRound(play, order, "rival", play.plan.serveAt) };
  }

  // Advance to the next order. If time ran out during the callout, the round ends.
  if (action.type !== "advance") return state;
  if (state.phase !== "playing" || !play.winner || play.pausedAt !== null) return state;
  if (timeLeftMs(play.roundStartedAt + GAME_DURATION_MS, action.now, play.roundPenaltyMs) <= 0) {
    return { phase: "over", play: { ...play, dumping: false, wrongItem: null, mistakeKind: null } };
  }
  const nextIndex = play.index + 1;
  const nextOrder = play.orders[nextIndex];
  if (!nextOrder || !action.plan) return { phase: "over", play: { ...play, dumping: false, wrongItem: null, mistakeKind: null } };
  return {
    phase: "playing",
    play: {
      ...play,
      index: nextIndex,
      youPours: [],
      dumping: false,
      wrongItem: null,
      mistakeKind: null,
      orderMistakes: 0,
      winner: null,
      winMs: null,
      startedAt: action.now,
      plan: action.plan,
    },
  };
}

/* -------------------------------------------------------------------- screen */

/** Where the standalone page goes when a shift is over or quit: the game
 *  selection screen in the app, never the website's download page. */
const GAME_SELECTION_HREF = "/?game=together";

/** How the app's back steps reach Speed Pour while it is open. */
export type SpeedPourBackHandler = {
  /** The phone's back step: asks before leaving a live shift, else leaves. */
  step: () => void;
  /** True when a browser back step must ask first instead of leaving. */
  interceptHistoryBack: () => boolean;
};

export function SpeedPour({
  onExit,
  backRef,
  onEarnScore,
}: {
  /** Close the game inside the app. Without it, Exit opens the game selection screen. */
  onExit?: (() => void) | undefined;
  backRef?: { current: SpeedPourBackHandler } | undefined;
  /** Banks the final round score in the wallet. */
  onEarnScore?: ((amount: number, eventId: string) => void) | undefined;
} = {}) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [now, setNow] = useState(() => Date.now());
  const [pulse, setPulse] = useState<{ item: ItemId; id: number } | null>(null);
  const [askExit, setAskExit] = useState(false);
  // The player's picture is picked in the Pour profile panel; both share one saved pick.
  const [profileIcon] = useState<ProfileIconId>(() => loadProfileIcon());
  const [rivalIcon, setRivalIcon] = useState<ProfileIconId>("crown");
  const [rivalName, setRivalName] = useState<string>(() => pickRivalName());
  const pulseCount = useRef(0);
  const roundId = useRef("");
  const awardedRound = useRef<string | null>(null);

  const play = state.play;
  const playing = state.phase === "playing";
  const hasWinner = Boolean(play && play.winner);
  const dumping = Boolean(play?.dumping);
  const winner = play?.winner ?? null;
  const nextOrder = play ? (play.orders[play.index + 1] ?? null) : null;
  const paused = Boolean(play && play.pausedAt !== null);
  const remainingMs =
    play && playing
      ? timeLeftMs(play.roundStartedAt + GAME_DURATION_MS, now, play.roundPenaltyMs)
      : 0;

  // The round clock ticks while playing, including during a serve callout.
  useEffect(() => {
    if (!playing || paused) return;
    const timer = window.setInterval(() => setNow(Date.now()), 66);
    return () => window.clearInterval(timer);
  }, [playing, paused]);

  // Time up ends the round at once, even during a callout or a glass dump.
  useEffect(() => {
    if (!playing || !play || paused) return;
    if (timeLeftMs(play.roundStartedAt + GAME_DURATION_MS, now, play.roundPenaltyMs) <= 0) {
      dispatch({ type: "timeUp", now });
    }
  }, [now, playing, play, paused]);

  // The rival serves on its last pour if the player has not served first.
  useEffect(() => {
    if (!playing || !play || play.winner || paused) return;
    if (remainingMs <= 0) return;
    if (now - play.startedAt >= play.plan.serveAt) dispatch({ type: "rivalWin" });
  }, [now, playing, play, paused, remainingMs]);

  // A ruined glass shakes, then empties.
  useEffect(() => {
    if (!playing || !dumping || paused) return;
    const timer = window.setTimeout(() => dispatch({ type: "dumpDone" }), 480);
    return () => window.clearTimeout(timer);
  }, [playing, dumping, paused]);

  // Hold the callout for a beat, then bring in the next order (or the result).
  useEffect(() => {
    if (!playing || !play || !winner || paused) return;
    // The first three rounds set the rival's pace for the rest of the minute.
    const pace = botPaceFromDrinks(play.paceSamples) ?? BOT_PACE_START;
    const timer = window.setTimeout(() => {
      dispatch({
        type: "advance",
        now: Date.now(),
        plan: nextOrder ? planBotForPace(nextOrder, pace, Math.random) : null,
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [playing, winner, nextOrder, paused]);

  // The final score banks once when a 60-second round ends naturally.
  useEffect(() => {
    if (state.phase !== "over" || !play || play.forfeit) return;
    const id = roundId.current;
    if (!id || awardedRound.current === id) return;
    awardedRound.current = id;
    onEarnScore?.(play.you, id);
  }, [state.phase, play, onEarnScore]);

  // Escape closes the exit prompt and the order carries on.
  useEffect(() => {
    if (!askExit) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const at = Date.now();
      setNow(at);
      dispatch({ type: "resume", now: at });
      setAskExit(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [askExit]);

  // The poured item leans toward the glass for a moment.
  useEffect(() => {
    if (!pulse) return;
    const timer = window.setTimeout(() => setPulse(null), 280);
    return () => window.clearTimeout(timer);
  }, [pulse]);

  function startShift() {
    const shift = makeOrderRun();
    const at = Date.now();
    // The rival takes a different name and profile icon for every new round.
    const pool = PROFILE_ICONS.filter((icon) => icon.id !== profileIcon);
    setRivalIcon(pool[Math.floor(Math.random() * pool.length)]?.id ?? "crown");
    setRivalName(pickRivalName());
    setNow(at);
    setPulse(null);
    roundId.current = newEventId("robot-round");
    awardedRound.current = null;
    dispatch({ type: "start", shift, plan: planBotForPace(shift[0]!, BOT_PACE_START, Math.random), now: at });
  }

  function pour(item: ItemId) {
    if (state.phase !== "playing" || !play || play.winner || play.dumping || play.pausedAt !== null) return;
    if (remainingMs <= 0) return;
    pulseCount.current += 1;
    setPulse({ item, id: pulseCount.current });
    dispatch({ type: "pour", item, now: Date.now() });
  }

  // Tap Serve before the glass is full: an underpour mistake.
  function serveEarly() {
    if (state.phase !== "playing" || !play || play.winner || play.dumping || play.pausedAt !== null) return;
    if (remainingMs <= 0 || play.youPours.length === 0) return;
    dispatch({ type: "underpour", now: Date.now() });
  }

  // The Exit pill during a live shift asks first: leaving gives the rival the win by default.
  function askToExit() {
    if (state.phase !== "playing" || !play) return;
    const at = Date.now();
    setNow(at);
    dispatch({ type: "pause", now: at });
    setAskExit(true);
  }

  function stayInShift() {
    const at = Date.now();
    setNow(at);
    dispatch({ type: "resume", now: at });
    setAskExit(false);
  }

  function leaveShift() {
    setAskExit(false);
    dispatch({ type: "forfeit", side: "you" });
  }

  // Quitting always lands on the game selection screen: inside the app the game
  // closes back to it; the standalone page opens the app straight on it.
  function exitGame() {
    if (onExit) onExit();
    else window.location.assign(GAME_SELECTION_HREF);
  }

  // A back step closes the exit prompt first, asks before leaving a live shift,
  // and otherwise leaves the game for the game selection screen.
  function stepBack() {
    if (askExit) {
      stayInShift();
      return;
    }
    if (state.phase === "playing" && play) {
      askToExit();
      return;
    }
    exitGame();
  }

  if (backRef) {
    backRef.current = {
      step: stepBack,
      interceptHistoryBack: () => state.phase === "playing" || askExit,
    };
  }

  // Inside the app the link closes the layer instead of loading another page.
  const onExitClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onExit) return;
    event.preventDefault();
    onExit();
  };

  const order = play ? (play.orders[play.index] ?? null) : null;
  const elapsed = play
    ? play.winner !== null
      ? (play.winMs ?? 0)
      : Math.max(0, now - play.startedAt)
    : 0;

  return (
    <main className="sp-page">
      <div className={`sp-frame sp-phase-${state.phase}`}>
        {state.phase === "intro" || !play || !order ? (
          <Intro onStart={startShift} onExitClick={onExitClick} />
        ) : (
          <>
            <TopBar remaining={remainingMs} onExit={askToExit} />
            <RivalPanel
              order={order}
              plan={play.plan}
              elapsed={elapsed}
              rivalScore={play.rival}
              rivalName={rivalName}
              rivalIcon={rivalIcon}
              winner={play.winner}
            />
            <ScoreBar you={play.you} rival={play.rival} rivalName={rivalName} />
            <Ticket order={order} pours={play.youPours} dumping={play.dumping} />
            <Station
              order={order}
              pours={play.youPours}
              dumping={play.dumping}
              mistakeKind={play.mistakeKind}
              winner={play.winner}
              locked={play.winner !== null || play.dumping || remainingMs <= 0}
              pulse={pulse?.item ?? null}
              youScore={play.you}
              youIcon={profileIcon}
              onPour={pour}
              onServeEarly={serveEarly}
            />
            {state.phase === "playing" && play.winner ? (
              <Callout
                winner={play.winner}
                ms={play.winMs ?? 0}
                points={play.results[play.results.length - 1]?.points ?? 0}
                rivalName={rivalName}
              />
            ) : null}
            {state.phase === "over" ? (
              <ResultCard
                play={play}
                rivalName={rivalName}
                onAgain={startShift}
                onIntro={() => dispatch({ type: "intro" })}
                onExitClick={onExitClick}
              />
            ) : null}
            {askExit && state.phase === "playing" ? (
              <ExitPrompt
                remaining={remainingMs}
                rivalName={rivalName}
                onStay={stayInShift}
                onLeave={leaveShift}
              />
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}

/* ---------------------------------------------------------------------- intro */

function Intro({ onStart, onExitClick }: { onStart: () => void; onExitClick: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const spirits = barItemsIn("spirit").slice(0, 4);
  return (
    <section className="sp-intro" aria-labelledby="sp-intro-title">
      <header className="sp-intro-brand">
        <PourerGlyph className="sp-intro-glyph" />
        <span>Competitive Pour</span>
        <em>robot race</em>
        <a
          className="sp-exit sp-exit-intro"
          href={GAME_SELECTION_HREF}
          onClick={onExitClick}
          aria-label="Exit Competitive Pour and go back to the games"
        >
          <span aria-hidden="true">←</span> Exit
        </a>
      </header>

      <div className="sp-hero">
        <div className="sp-hero-bottles" aria-hidden="true">
          {spirits.map((item) => (
            <span key={item.id} className="sp-hero-bottle">
              <SpiritBottleArt item={item} />
            </span>
          ))}
          <i className="sp-hero-shelf" />
        </div>
        <h1 id="sp-intro-title">
          Race the bar.
          <br />
          <span>Beat the robot.</span>
        </h1>
        <p>
          A 60-second score rush against a robot. Serve as many random drinks as you can before time runs out. Every
          finished drink scores points; every mistake costs time and points.
        </p>
      </div>

      <ol className="sp-rules">
        <li>
          <b>1</b>
          <span>Read the ticket. Tap the exact bottles, mixers and garnishes it lists. Any order will do.</span>
        </li>
        <li>
          <b>2</b>
          <span>A finished drink scores {DRINK_POINTS} points, or {DRINK_POINTS + PERFECT_DRINK_BONUS} points with no mistake on that drink.</span>
        </li>
        <li>
          <b>3</b>
          <span>A wrong item or an overpour (tapping an item you already poured) dumps the glass: -{MISTAKE_TIME_PENALTY_MS / 1000} seconds and -{MISTAKE_POINT_PENALTY} points.</span>
        </li>
        <li>
          <b>4</b>
          <span>An underpour (tapping Serve early before the glass is full) also dumps the glass: -{MISTAKE_TIME_PENALTY_MS / 1000} seconds and -{MISTAKE_POINT_PENALTY} points.</span>
        </li>
        <li>
          <b>5</b>
          <span>Serve more points than the robot in 60 seconds. The robot matches your pace after your first three drinks. Leave early and it wins by default.</span>
        </li>
      </ol>

      <button type="button" className="sp-start" onClick={onStart}>
        Start the shift <span aria-hidden="true">→</span>
      </button>
      <p className="sp-intro-note">
        Competitive Pour · Race a robot · 60-second score rush · {barItemsIn("spirit").length} bottles ·{" "}
        {barItemsIn("mixer").length} mixers · {barItemsIn("garnish").length} garnishes
      </p>
    </section>
  );
}

/* --------------------------------------------------------------------- top bar */

function TopBar({
  remaining,
  onExit,
}: {
  remaining: number;
  onExit: () => void;
}) {
  return (
    <header className="sp-top">
      <div className="sp-brand">
        <PourerGlyph className="sp-brand-glyph" />
        <span>Competitive Pour</span>
        <em>robot race</em>
      </div>
      <div className="sp-top-meta">
        <span className="sp-clock" aria-label={`Time left: ${formatGameClock(remaining)}`}>
          {formatGameClock(remaining)}
        </span>
        <button type="button" className="sp-exit" onClick={onExit} aria-haspopup="dialog" aria-label="Exit Competitive Pour">
          <span aria-hidden="true">←</span> Exit
        </button>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ rival panel */

function RivalPanel({
  order,
  plan,
  elapsed,
  rivalScore,
  rivalName,
  rivalIcon,
  winner,
}: {
  order: ShiftOrder;
  plan: BotPlan;
  elapsed: number;
  rivalScore: number;
  rivalName: string;
  rivalIcon: ProfileIconId;
  winner: Winner | null;
}) {
  const rivalPours = botGlassAt(plan, elapsed);
  const layers = rivalPours
    .filter((id) => BAR_BY_ID[id].group !== "garnish")
    .map((id) => BAR_BY_ID[id].color);
  const garnishes = rivalPours.filter((id) => BAR_BY_ID[id].group === "garnish");
  const dumped = botJustDumped(plan, elapsed) && winner === null;
  const served = winner === "rival";
  return (
    <section className={`sp-rival${served ? " is-served" : ""}`} aria-label={`${rivalName}'s bar across the room`}>
      <RivalScene
        glass={order.glass}
        layers={layers}
        total={totalPours(order)}
        garnishes={garnishes}
        dumped={dumped}
      />
      <div className="sp-rival-top">
        <span className="sp-rival-tag">
          <b>{rivalScore}</b> {rivalName}
          <ProfileIcon id={rivalIcon} size={30} className="sp-score-icon" />
        </span>
      </div>
      {served ? (
        <span className="sp-rival-served" aria-hidden="true">
          Served!
        </span>
      ) : null}
      {dumped ? (
        <span className="sp-rival-oops" aria-hidden="true">
          Oops!
        </span>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------- score bar */

function ScoreBar({
  you,
  rival,
  rivalName,
}: {
  you: number;
  rival: number;
  rivalName: string;
}) {
  return (
    <section className="sp-scorebar" aria-label={`Score: you ${you}, ${rivalName} ${rival}.`}>
      <span className="sp-rush-note">
        You <b>{you}</b> · {rivalName} <b>{rival}</b> · {DRINK_POINTS} points a drink, +{PERFECT_DRINK_BONUS} for a
        clean drink
      </span>
    </section>
  );
}

/* ---------------------------------------------------------------------- ticket */

function Ticket({
  order,
  pours,
  dumping,
}: {
  order: ShiftOrder;
  pours: ItemId[];
  dumping: boolean;
}) {
  const glass = GAME_GLASSES[order.glass];
  const total = totalPours(order);
  const chips = recipeChips(order, pours);
  return (
    <section className={`sp-ticket${dumping ? " is-dumping" : ""}`} aria-label={`${order.customer.name}'s order: ${order.name}`}>
      <div className="sp-ticket-head">
        <div className="sp-ticket-who">
          <span className="sp-ticket-customer">{order.customer.name}'s order</span>
          <h1 className="sp-ticket-drink">{order.name}</h1>
        </div>
        <div className="sp-ticket-glass" aria-hidden="true">
          <GlassSvg glass={order.glass} layers={[]} total={total} height="var(--sp-ticket-glass-h)" />
          <div>
            <strong>{glass.name}</strong>
            <small>{total} pours</small>
          </div>
        </div>
      </div>
      <div className="sp-chips">
        {chips.map((chip) => (
          <span
            key={chip.item.id}
            className={`sp-chip${chip.left === 0 ? " done" : chip.done > 0 ? " part" : ""}`}
            aria-label={`${chip.item.name}: ${chip.left === 0 ? "done" : `${chip.left} left`}`}
          >
            <i style={{ background: chip.item.color }} aria-hidden="true" />
            <span>{chip.item.short}</span>
            <b>{chip.left === 0 ? "✓" : `×${chip.left}`}</b>
          </span>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- station */

function Station({
  order,
  pours,
  dumping,
  mistakeKind,
  winner,
  locked,
  pulse,
  youScore,
  youIcon,
  onPour,
  onServeEarly,
}: {
  order: ShiftOrder;
  pours: ItemId[];
  dumping: boolean;
  mistakeKind: MistakeKind | null;
  winner: Winner | null;
  locked: boolean;
  pulse: ItemId | null;
  youScore: number;
  youIcon: ProfileIconId;
  onPour: (item: ItemId) => void;
  onServeEarly: () => void;
}) {
  const glass = GAME_GLASSES[order.glass];
  const total = totalPours(order);
  const layers = pours.filter((id) => BAR_BY_ID[id].group !== "garnish").map((id) => BAR_BY_ID[id].color);
  const garnishes = pours.filter((id) => BAR_BY_ID[id].group === "garnish");
  const last = pours.length ? BAR_BY_ID[pours[pours.length - 1]!] : null;
  const shape = GLASS_SHAPES[order.glass];
  const chipById = new Map(recipeChips(order, pours).map((chip) => [chip.item.id, chip]));
  return (
    <section className={`sp-station${locked ? " is-locked" : ""}`} aria-label="Your bar">
      <div className="sp-stage">
        <div className="sp-stage-scene">
          <svg
            className="sp-stage-bar"
            viewBox="0 0 360 126"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <BarBackdrop />
          </svg>
          <div className="sp-glass-slot">
            <div
              className={`sp-glass-wrap sp-glass-${order.glass}${dumping ? " is-dumping" : ""}${winner === "you" ? " is-served" : ""}`}
              style={{ aspectRatio: String(shape.aspect) }}
            >
              {last && last.group !== "garnish" && !dumping ? (
                <span key={`${pours.length}-${last.id}`} className="sp-stream" style={{ background: last.color }} aria-hidden="true" />
              ) : null}
              <GlassSvg
                glass={order.glass}
                layers={layers}
                total={total}
                garnishes={garnishes}
                height="100%"
                label={
                  dumping
                    ? "Ruined glass"
                    : `Your ${glass.name}: ${Math.min(pours.length, total)} of ${total} pours`
                }
              />
            </div>
          </div>
        </div>
        <span className="sp-you-tag">
          <ProfileIcon id={youIcon} size={30} className="sp-score-icon" />
          You <b>{youScore}</b>
        </span>
        <span className="sp-fill-tag" aria-hidden="true">
          {Math.min(pours.length, total)} / {total}
        </span>
        <p className={`sp-stage-note${dumping ? " warn" : ""}`} role="status">
          {dumping
            ? mistakeKind
              ? mistakeMessage(mistakeKind)
              : "Glass dumped!"
            : winner
              ? ""
              : pours.length
                ? "Keep pouring"
                : "Tap an item to pour"}
        </p>
        {pours.length > 0 && !winner && !locked ? (
          <button type="button" className="sp-early" onClick={onServeEarly}>
            Serve early
          </button>
        ) : null}
      </div>

      <div className="sp-bar">
        <div
          className="sp-row sp-row-spirit"
          role="group"
          aria-label="Spirit bottles with speed pourers. Swipe sideways for more."
          onWheel={scrollShelf}
        >
          {barItemsIn("spirit").map((item) => (
            <BarButton
              key={item.id}
              item={item}
              need={chipById.get(item.id)}
              locked={locked}
              pouring={pulse === item.id}
              onPour={onPour}
            />
          ))}
        </div>
        <div
          className="sp-row sp-row-mixer"
          role="group"
          aria-label="Mixers and ingredients. Swipe sideways for more."
          onWheel={scrollShelf}
        >
          {barItemsIn("mixer").map((item) => (
            <BarButton
              key={item.id}
              item={item}
              need={chipById.get(item.id)}
              locked={locked}
              pouring={pulse === item.id}
              onPour={onPour}
            />
          ))}
        </div>
        <div
          className="sp-row sp-row-garnish"
          role="group"
          aria-label="Garnishes. Swipe sideways for more."
          onWheel={scrollShelf}
        >
          {barItemsIn("garnish").map((item) => (
            <BarButton
              key={item.id}
              item={item}
              need={chipById.get(item.id)}
              locked={locked}
              pouring={pulse === item.id}
              onPour={onPour}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** On a mouse wheel, a sideways swipe over a shelf moves that shelf. */
function scrollShelf(event: WheelEvent<HTMLDivElement>) {
  const shelf = event.currentTarget;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) shelf.scrollLeft += event.deltaY;
}

function BarButton({
  item,
  need,
  locked,
  pouring,
  onPour,
}: {
  item: BarItem;
  need?: RecipeChip | undefined;
  locked: boolean;
  pouring: boolean;
  onPour: (item: ItemId) => void;
}) {
  const total = need?.total ?? 0;
  const got = need ? Math.min(need.done, total) : 0;
  const done = Boolean(need && need.left === 0 && total > 0);
  const partial = total > 1 && got > 0 && !done;
  const state = done ? " done" : partial ? " part" : "";
  return (
    <button
      type="button"
      className={`sp-item sp-item-${item.group}${pouring ? " is-pouring" : ""}${state}`}
      onClick={() => onPour(item.id)}
      disabled={locked}
      aria-label={`${item.group === "garnish" ? "Add" : "Pour"} ${item.name}`}
    >
      <span className="sp-art" aria-hidden="true">
        {item.group === "spirit" ? (
          <SpiritBottleArt item={item} />
        ) : item.group === "mixer" ? (
          <MixerBottleArt item={item} />
        ) : (
          <GarnishBowlArt item={item} />
        )}
      </span>
      {done ? (
        <b className="sp-item-done" aria-hidden="true">✓</b>
      ) : total > 1 ? (
        <em className="sp-item-need" aria-hidden="true">
          {got > 0 ? `${got}/${total}` : `×${total}`}
        </em>
      ) : null}
      <span className="sp-item-name" aria-hidden="true">
        {item.short}
      </span>
    </button>
  );
}

/* --------------------------------------------------------------------- callout */

function Callout({
  winner,
  ms,
  points,
  rivalName,
}: {
  winner: Winner;
  ms: number;
  points: number;
  rivalName: string;
}) {
  return (
    <div className={`sp-callout ${winner}`} role="status" aria-live="assertive">
      <p>{formatSeconds(ms)}</p>
      <strong>
        {winner === "you"
          ? `Served! +${points} points`
          : `${rivalName} takes the drink`}
      </strong>
      <small>Next drink coming up…</small>
    </div>
  );
}

/* ----------------------------------------------------------------- exit prompt */

function ExitPrompt({
  remaining,
  rivalName,
  onStay,
  onLeave,
}: {
  remaining: number;
  rivalName: string;
  onStay: () => void;
  onLeave: () => void;
}) {
  return (
    <div
      className="sp-exit-modal"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sp-exit-title"
      aria-describedby="sp-exit-text"
    >
      <div className="sp-exit-card">
        <p className="sp-result-eyebrow">
          {formatGameClock(remaining)} left · paused
        </p>
        <h2 id="sp-exit-title">Leave the shift?</h2>
        <p id="sp-exit-text" className="sp-exit-text">
          If you exit now, {rivalName} <b>wins by default</b> and you bank no points. The clock waits while you decide.
        </p>
        <button type="button" className="sp-start" onClick={onStay} autoFocus>
          Keep playing <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="sp-ghost sp-exit-leave" onClick={onLeave}>
          Exit — {rivalName} wins by default
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- result */

function ResultCard({
  play,
  rivalName,
  onAgain,
  onIntro,
  onExitClick,
}: {
  play: Play;
  rivalName: string;
  onAgain: () => void;
  onIntro: () => void;
  onExitClick: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const left = play.forfeit ? defaultWin(play.forfeit) : null;
  const draw = !left && play.you === play.rival;
  const youWon = left ? left.winner === "you" : play.you > play.rival;
  const title = left
    ? left.winner === "rival"
      ? `${rivalName} wins by default`
      : left.title
    : draw
      ? "Draw!"
      : youWon
        ? "You win the race!"
        : `${rivalName} wins the race`;
  const note = left
    ? left.winner === "rival"
      ? `You left the shift, so ${rivalName} takes the win by default.`
      : `${rivalName} left the shift, so you take the win by default.`
    : null;
  return (
    <div className="sp-result" role="dialog" aria-modal="true" aria-labelledby="sp-result-title">
      <div className={`sp-result-card${youWon ? " you-win" : " rival-win"}`}>
        <p className="sp-result-eyebrow">{left ? "Shift ended early" : "Time's up"}</p>
        <h2 id="sp-result-title">{title}</h2>
        {left ? (
          <p className="sp-result-note">{note}</p>
        ) : (
          <div className="sp-result-score" aria-label={`Final score: you ${play.you}, ${rivalName} ${play.rival}`}>
            <span className="you">
              <small>You</small>
              <b>{play.you}</b>
            </span>
            <em>–</em>
            <span className="rival">
              <b>{play.rival}</b>
              <small>{rivalName}</small>
            </span>
          </div>
        )}
        {!left ? (
          <p className="sp-result-note">
            {DRINK_POINTS} points a drink · +{PERFECT_DRINK_BONUS} for a clean drink · -{MISTAKE_TIME_PENALTY_MS / 1000} s and -{MISTAKE_POINT_PENALTY} points a mistake
          </p>
        ) : null}
        {play.results.length > 0 ? (
          <ol className="sp-result-list">
            {play.results.map((result, slot) => (
              <li key={`${result.orderId}-${slot}`}>
                <span className="sp-result-no">{slot + 1}</span>
                <span className="sp-result-name">
                  {result.name}
                  <small>{GAME_GLASSES[result.glass].name}</small>
                </span>
                <span className={`sp-result-win ${result.winner}`}>
                  {result.winner === "you" ? `You +${result.points}` : `${rivalName} +${result.points}`}
                </span>
              </li>
            ))}
          </ol>
        ) : null}
        <button type="button" className="sp-start" onClick={onAgain} autoFocus>
          Play another minute <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="sp-ghost" onClick={onIntro}>
          How to play
        </button>
        <a className="sp-exit-link" href={GAME_SELECTION_HREF} onClick={onExitClick}>
          <span aria-hidden="true">←</span> Exit game
        </a>
      </div>
    </div>
  );
}

