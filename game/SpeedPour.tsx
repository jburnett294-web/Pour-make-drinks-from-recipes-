// Speed Pour: the screen for the bar-rush playtest. The rules live in
// src/lib/speed-pour.ts; this file draws the game and runs the clock.

import { useEffect, useReducer, useRef, useState, type MouseEvent } from "react";

import "./speed-pour.css";

import {
  BAR_BY_ID,
  GAME_GLASSES,
  barItemsIn,
  botGlassAt,
  botJustDumped,
  defaultWin,
  formatSeconds,
  isComplete,
  makeShift,
  needsPour,
  pickRivalName,
  planBot,
  recipeChips,
  totalPours,
  type BarItem,
  type BotPlan,
  type GlassKey,
  type ItemId,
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
};

type Play = {
  orders: ShiftOrder[];
  index: number;
  you: number;
  rival: number;
  youPours: ItemId[];
  dumping: boolean;
  wrongItem: ItemId | null;
  winner: Winner | null;
  winMs: number | null;
  startedAt: number;
  plan: BotPlan;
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
  | { type: "dumpDone" }
  | { type: "rivalWin" }
  | { type: "advance"; now: number; plan: BotPlan | null }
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
    winner: null,
    winMs: null,
    startedAt: now,
    plan,
    results: [],
    forfeit: null,
    pausedAt: null,
  };
}

function finishedRound(play: Play, order: ShiftOrder, winner: Winner, ms: number): Play {
  return {
    ...play,
    winner,
    winMs: ms,
    you: play.you + (winner === "you" ? 1 : 0),
    rival: play.rival + (winner === "rival" ? 1 : 0),
    results: [...play.results, { orderId: order.id, name: order.name, glass: order.glass, winner, ms }],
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
    // Leaving before the last order is decided gives the shift to the other side.
    return {
      phase: "over",
      play: { ...play, forfeit: action.side, pausedAt: null, dumping: false, wrongItem: null },
    };
  }

  if (action.type === "pause") {
    if (state.phase !== "playing" || play.pausedAt !== null || play.forfeit) return state;
    return { ...state, play: { ...play, pausedAt: action.now } };
  }

  if (action.type === "resume") {
    if (state.phase !== "playing" || play.pausedAt === null) return state;
    const waited = Math.max(0, action.now - play.pausedAt);
    // Push the start time forward by the wait so the clock and the rival carry on where they stopped.
    return { ...state, play: { ...play, pausedAt: null, startedAt: play.startedAt + waited } };
  }

  if (action.type === "pour") {
    if (state.phase !== "playing" || play.winner || play.dumping || play.pausedAt !== null) return state;
    const order = play.orders[play.index];
    if (!order) return state;
    // A tap that does not belong in the recipe ruins the glass. It is shown and
    // then dumped, so the player starts this order again.
    if (!needsPour(order, play.youPours, action.item)) {
      return { ...state, play: { ...play, youPours: [...play.youPours, action.item], dumping: true, wrongItem: action.item } };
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

  if (action.type === "dumpDone") {
    if (!play.dumping || play.pausedAt !== null) return state;
    if (play.winner) return { ...state, play: { ...play, dumping: false, wrongItem: null } };
    return { ...state, play: { ...play, dumping: false, wrongItem: null, youPours: [] } };
  }

  if (action.type === "rivalWin") {
    if (state.phase !== "playing" || play.winner || play.pausedAt !== null) return state;
    const order = play.orders[play.index];
    if (!order) return state;
    return { phase: "playing", play: finishedRound(play, order, "rival", play.plan.serveAt) };
  }

  // Advance to the next order. Every order is raced, even when one player is
  // already ahead; only the last order moves the game to the result card.
  if (!play.winner || play.pausedAt !== null) return state;
  const nextIndex = play.index + 1;
  const nextOrder = play.orders[nextIndex];
  if (!nextOrder || !action.plan) return { phase: "over", play };
  return {
    phase: "playing",
    play: {
      ...play,
      index: nextIndex,
      youPours: [],
      dumping: false,
      wrongItem: null,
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
}: {
  /** Close the game inside the app. Without it, Exit opens the game selection screen. */
  onExit?: (() => void) | undefined;
  backRef?: { current: SpeedPourBackHandler } | undefined;
} = {}) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const [now, setNow] = useState(() => Date.now());
  const [pulse, setPulse] = useState<{ item: ItemId; id: number } | null>(null);
  const [askExit, setAskExit] = useState(false);
  // The player's picture is picked in the Pour profile panel; both share one saved pick.
  const [profileIcon] = useState<ProfileIconId>(() => loadProfileIcon());
  const [rivalIcon, setRivalIcon] = useState<ProfileIconId>("landlady");
  const [rivalName, setRivalName] = useState<string>(() => pickRivalName());
  const pulseCount = useRef(0);

  const play = state.play;
  const playing = state.phase === "playing";
  const hasWinner = Boolean(play && play.winner);
  const roundIndex = play?.index ?? -1;
  const dumping = Boolean(play?.dumping);
  const winner = play?.winner ?? null;
  const nextOrder = play ? (play.orders[play.index + 1] ?? null) : null;
  const paused = Boolean(play && play.pausedAt !== null);

  // The race clock ticks while an order is live and stops when it is won or while the exit prompt is open.
  useEffect(() => {
    if (!playing || hasWinner || paused) return;
    const timer = window.setInterval(() => setNow(Date.now()), 66);
    return () => window.clearInterval(timer);
  }, [playing, hasWinner, roundIndex, paused]);

  // The rival serves on its last pour if the player has not served first.
  useEffect(() => {
    if (!playing || !play || play.winner || paused) return;
    if (now - play.startedAt >= play.plan.serveAt) dispatch({ type: "rivalWin" });
  }, [now, playing, play, paused]);

  // A ruined glass shakes, then empties.
  useEffect(() => {
    if (!playing || !dumping || paused) return;
    const timer = window.setTimeout(() => dispatch({ type: "dumpDone" }), 480);
    return () => window.clearTimeout(timer);
  }, [playing, dumping, paused]);

  // Hold the callout for a beat, then bring in the next order (or the result).
  useEffect(() => {
    if (!playing || !play || !winner || paused) return;
    // Each order the rival gets a level harder: order 1 is easy, order 5 is hard.
    const nextRound = play.index + 2;
    const timer = window.setTimeout(() => {
      dispatch({ type: "advance", now: Date.now(), plan: nextOrder ? planBot(nextOrder, Math.random, nextRound) : null });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [playing, winner, nextOrder, paused]);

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
    const shift = makeShift();
    const at = Date.now();
    // The rival takes a different name and profile icon for every new shift.
    const pool = PROFILE_ICONS.filter((icon) => icon.id !== profileIcon);
    setRivalIcon(pool[Math.floor(Math.random() * pool.length)]?.id ?? "landlady");
    setRivalName(pickRivalName());
    setNow(at);
    setPulse(null);
    dispatch({ type: "start", shift, plan: planBot(shift[0]!, Math.random, 1), now: at });
  }

  function pour(item: ItemId) {
    if (state.phase !== "playing" || !play || play.winner || play.dumping || play.pausedAt !== null) return;
    pulseCount.current += 1;
    setPulse({ item, id: pulseCount.current });
    dispatch({ type: "pour", item, now: Date.now() });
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
            <TopBar orderNo={play.index + 1} totalOrders={play.orders.length} elapsed={elapsed} onExit={askToExit} />
            <RivalPanel
              order={order}
              plan={play.plan}
              elapsed={elapsed}
              rivalScore={play.rival}
              rivalName={rivalName}
              rivalIcon={rivalIcon}
              winner={play.winner}
            />
            <ScoreBar
              you={play.you}
              rival={play.rival}
              results={play.results}
              index={play.index}
              totalOrders={play.orders.length}
              rivalName={rivalName}
            />
            <Ticket order={order} pours={play.youPours} dumping={play.dumping} />
            <Station
              order={order}
              pours={play.youPours}
              dumping={play.dumping}
              winner={play.winner}
              locked={play.winner !== null || play.dumping}
              pulse={pulse?.item ?? null}
              youScore={play.you}
              youIcon={profileIcon}
              onPour={pour}
            />
            {state.phase === "playing" && play.winner ? (
              <Callout
                winner={play.winner}
                ms={play.winMs ?? 0}
                orderNo={play.index + 1}
                totalOrders={play.orders.length}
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
                orderNo={play.index + 1}
                totalOrders={play.orders.length}
                elapsed={elapsed}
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
  const spirits = barItemsIn("spirit");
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
          Five random orders against a robot, from a two-pour shot to a seven-pour jug. Twelve things on the bar. The
          fastest full glass takes the order.
        </p>
      </div>

      <ol className="sp-rules">
        <li>
          <b>1</b>
          <span>Read the ticket. Tap the exact bottles, mixers and garnishes it lists. Any order will do.</span>
        </li>
        <li>
          <b>2</b>
          <span>Every tap fills the glass. A wrong tap ruins the drink: the glass is dumped and you start over.</span>
        </li>
        <li>
          <b>3</b>
          <span>The first full glass takes the order and the point.</span>
        </li>
        <li>
          <b>4</b>
          <span>All five orders are raced. A win never stops the shift. Most points at the end wins.</span>
        </li>
        <li>
          <b>5</b>
          <span>Your robot rival starts easy and gets faster each order. Leave the shift early and it wins by default.</span>
        </li>
      </ol>

      <button type="button" className="sp-start" onClick={onStart}>
        Start the shift <span aria-hidden="true">→</span>
      </button>
      <p className="sp-intro-note">
        Competitive Pour · Race a robot · 4 pourer bottles · 4 mixers · 4 garnishes
      </p>
    </section>
  );
}

/* --------------------------------------------------------------------- top bar */

function TopBar({
  orderNo,
  totalOrders,
  elapsed,
  onExit,
}: {
  orderNo: number;
  totalOrders: number;
  elapsed: number;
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
        <span className="sp-order-no">
          Order {orderNo}/{totalOrders}
        </span>
        <span className="sp-clock" aria-label={`Order clock: ${formatSeconds(elapsed)}`}>
          {formatSeconds(elapsed)}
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
  const layers = botGlassAt(plan, elapsed).map((id) => BAR_BY_ID[id].color);
  const dumped = botJustDumped(plan, elapsed) && winner === null;
  const served = winner === "rival";
  return (
    <section className={`sp-rival${served ? " is-served" : ""}`} aria-label={`${rivalName}'s bar across the room`}>
      <RivalScene
        glass={order.glass}
        layers={layers}
        total={totalPours(order)}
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
  results,
  index,
  totalOrders,
  rivalName,
}: {
  you: number;
  rival: number;
  results: RoundResult[];
  index: number;
  totalOrders: number;
  rivalName: string;
}) {
  return (
    <section className="sp-scorebar" aria-label={`Score: you ${you}, ${rivalName} ${rival}. Order ${index + 1} of ${totalOrders}.`}>
      <span className="sp-pips" aria-hidden="true">
        {Array.from({ length: totalOrders }, (_, slot) => {
          const result = results[slot];
          const state = result ? result.winner : slot === index ? "now" : "todo";
          return <i key={slot} className={`sp-pip ${state}`} />;
        })}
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
  winner,
  locked,
  pulse,
  youScore,
  youIcon,
  onPour,
}: {
  order: ShiftOrder;
  pours: ItemId[];
  dumping: boolean;
  winner: Winner | null;
  locked: boolean;
  pulse: ItemId | null;
  youScore: number;
  youIcon: ProfileIconId;
  onPour: (item: ItemId) => void;
}) {
  const glass = GAME_GLASSES[order.glass];
  const total = totalPours(order);
  const layers = pours.map((id) => BAR_BY_ID[id].color);
  const last = pours.length ? BAR_BY_ID[pours[pours.length - 1]!] : null;
  const shape = GLASS_SHAPES[order.glass];
  return (
    <section className={`sp-station${locked ? " is-locked" : ""}`} aria-label="Your bar">
      <div className="sp-stage">
        <svg
          className="sp-stage-bar"
          viewBox="0 0 360 126"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <BarBackdrop />
        </svg>
        <span className="sp-you-tag">
          <ProfileIcon id={youIcon} size={30} className="sp-score-icon" />
          You <b>{youScore}</b>
        </span>
        <span className="sp-fill-tag" aria-hidden="true">
          {Math.min(pours.length, total)} / {total}
        </span>
        <div
          className={`sp-glass-wrap sp-glass-${order.glass}${dumping ? " is-dumping" : ""}${winner === "you" ? " is-served" : ""}`}
          style={{ aspectRatio: String(shape.aspect) }}
        >
          {last && !dumping ? (
            <span key={`${pours.length}-${last.id}`} className="sp-stream" style={{ background: last.color }} aria-hidden="true" />
          ) : null}
          <GlassSvg
            glass={order.glass}
            layers={layers}
            total={total}
            height="100%"
            label={
              dumping
                ? "Ruined glass"
                : `Your ${glass.name}: ${Math.min(pours.length, total)} of ${total} pours`
            }
          />
        </div>
        <p className={`sp-stage-note${dumping ? " warn" : ""}`} role="status">
          {dumping ? "Wrong pour — glass dumped!" : winner ? "" : pours.length ? "Keep pouring" : "Tap an item to pour"}
        </p>
      </div>

      <div className="sp-bar">
        <div className="sp-row sp-row-spirit" role="group" aria-label="Spirit bottles with speed pourers">
          {barItemsIn("spirit").map((item) => (
            <BarButton key={item.id} item={item} locked={locked} pouring={pulse === item.id} onPour={onPour} />
          ))}
        </div>
        <div className="sp-row sp-row-mixer" role="group" aria-label="Mixers">
          {barItemsIn("mixer").map((item) => (
            <BarButton key={item.id} item={item} locked={locked} pouring={pulse === item.id} onPour={onPour} />
          ))}
        </div>
        <div className="sp-row sp-row-garnish" role="group" aria-label="Garnishes">
          {barItemsIn("garnish").map((item) => (
            <BarButton key={item.id} item={item} locked={locked} pouring={pulse === item.id} onPour={onPour} />
          ))}
        </div>
      </div>
    </section>
  );
}

function BarButton({
  item,
  locked,
  pouring,
  onPour,
}: {
  item: BarItem;
  locked: boolean;
  pouring: boolean;
  onPour: (item: ItemId) => void;
}) {
  return (
    <button
      type="button"
      className={`sp-item sp-item-${item.group}${pouring ? " is-pouring" : ""}`}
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
  orderNo,
  totalOrders,
  rivalName,
}: {
  winner: Winner;
  ms: number;
  orderNo: number;
  totalOrders: number;
  rivalName: string;
}) {
  const last = orderNo >= totalOrders;
  return (
    <div className={`sp-callout ${winner}`} role="status" aria-live="assertive">
      <p>
        Order {orderNo} of {totalOrders} · {formatSeconds(ms)}
      </p>
      <strong>{winner === "you" ? "Served first! +1" : `${rivalName} takes the order`}</strong>
      <small>{last ? "Tallying the shift…" : "Next order coming up…"}</small>
    </div>
  );
}

/* ----------------------------------------------------------------- exit prompt */

function ExitPrompt({
  orderNo,
  totalOrders,
  elapsed,
  rivalName,
  onStay,
  onLeave,
}: {
  orderNo: number;
  totalOrders: number;
  elapsed: number;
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
          Order {orderNo} of {totalOrders} · {formatSeconds(elapsed)} paused
        </p>
        <h2 id="sp-exit-title">Leave the shift?</h2>
        <p id="sp-exit-text" className="sp-exit-text">
          If you exit now, {rivalName} <b>wins by default</b>. The clock waits while you decide.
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
  const youWon = left ? left.winner === "you" : play.you > play.rival;
  const title = left
    ? left.winner === "rival"
      ? `${rivalName} wins by default`
      : left.title
    : youWon
      ? "You win the shift!"
      : `${rivalName} takes the shift`;
  const note = left
    ? left.winner === "rival"
      ? `You left the shift, so ${rivalName} takes the win by default.`
      : `${rivalName} left the shift, so you take the win by default.`
    : null;
  return (
    <div className="sp-result" role="dialog" aria-modal="true" aria-labelledby="sp-result-title">
      <div className={`sp-result-card${youWon ? " you-win" : " rival-win"}`}>
        <p className="sp-result-eyebrow">
          {left ? `Shift ended early · order ${play.index + 1} of ${play.orders.length}` : "Shift complete"}
        </p>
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
                  {result.winner === "you" ? "You" : rivalName} · {formatSeconds(result.ms)}
                </span>
              </li>
            ))}
          </ol>
        ) : null}
        <button type="button" className="sp-start" onClick={onAgain} autoFocus>
          Play another shift <span aria-hidden="true">→</span>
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

