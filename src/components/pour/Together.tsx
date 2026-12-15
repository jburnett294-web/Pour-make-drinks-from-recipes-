import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  formatGameClock,
  GAME_DURATION_MS,
  MISTAKE_POINT_PENALTY,
  MISTAKE_TIME_PENALTY_MS,
  mistakeMessage,
  timeLeftMs,
  type MistakeKind,
} from "@/lib/game-rules";
import { connectRealtime, type RealtimeMessage, type RealtimeStatus } from "@/lib/realtime";
import {
  createTogetherRoom,
  fetchTogetherRoom,
  joinTogetherRoom,
  leaveTogetherRace,
  pickTogetherIngredient,
  serveTogetherRace,
  startTogetherRace,
  TogetherRequestError,
  togetherColor,
  togetherCounts,
  togetherRecipeParts,
  type TogetherIngredient,
  type TogetherRoom,
} from "@/lib/together";
import { BarBackdrop } from "../../../game/RivalScene";
import { TogetherTileBar } from "./TogetherBar";
import { LiveGlass } from "./TogetherGlass";
import { CasualIcon, TogetherCasual } from "./TogetherCasual";
import { RobotIcon } from "./TogetherRobot";

/** A speed-pour bottle with a pourer, for the Competitive Pour card. */
export function SpeedPourIcon({ size = 24 }: { size?: number }) {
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
      <path d="M9.5 3h3.5v2.6l2 3.2V19a2 2 0 0 1-2 2h-3.5a2 2 0 0 1-2-2V8.8l2-3.2V3Z" />
      <path d="M9.8 3.2h2.9" />
      <path d="M8 12.5h7M8 16h7" />
    </svg>
  );
}

/** Two glasses, tilted together, for the Pour Together tab. */
export function CheersIcon({ size = 23 }: { size?: number }) {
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
      <path d="M3.5 4.5h6l-1 7.2a2.2 2.2 0 0 1-4.3 0L3.2 8.4" />
      <path d="M6.4 14.1v5.4M4.2 20h4.5" />
      <path d="M20.5 4.5h-6.1l1 7.2a2.2 2.2 0 0 0 4.3 0l-.2-3.3" />
      <path d="M17.5 14.1v5.4M15.3 20H20" />
      <path d="m10.2 2.4.7 1.2M13.6 2.1l-.5 1.2" />
    </svg>
  );
}

/** How the app's back steps reach the game that is open. */
export type TogetherBackHandler = {
  /** The phone's back step. A live room or race asks before it leaves. */
  step: () => void;
  /** True when a browser back step must ask first instead of leaving the game. */
  interceptHistoryBack: () => boolean;
  /** Close the game without a confirm, as the long-absence reset does. */
  dismiss: () => void;
};

export function TogetherGame({
  userName,
  onExit,
  onSpeedPour,
  initialCompetitive,
  backRef,
  isSubscriber,
  onRequestSubscription,
  onEarnScore,
  onWalletRefresh,
}: {
  userName: string;
  onExit: () => void;
  /** Opens the robot race inside the app. Leaving it returns to Competitive Pour. */
  onSpeedPour?: (() => void) | undefined;
  /** Opens straight on the Competitive Pour submenu. */
  initialCompetitive?: boolean | undefined;
  backRef?: { current: TogetherBackHandler } | undefined;
  /** Live-player rooms are part of Pour Plus. */
  isSubscriber: boolean;
  onRequestSubscription: () => void;
  onEarnScore?: ((amount: number, eventId: string) => void) | undefined;
  onWalletRefresh?: (() => void) | undefined;
}) {
  const [code, setCode] = useState<string | null>(null);
  const [casual, setCasual] = useState(false);
  const [competitive, setCompetitive] = useState(Boolean(initialCompetitive));
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState<TogetherRoom | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<RealtimeStatus>("connecting");
  const [wrong, setWrong] = useState<string | null>(null);
  const [mistake, setMistake] = useState<MistakeKind | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [serving, setServing] = useState(false);
  const [serveFailed, setServeFailed] = useState(false);
  // The server's clock minus this phone's clock. The screen clock uses it.
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const connectionRef = useRef<ReturnType<typeof connectRealtime> | null>(null);
  // One tap at a time, so two fast taps cannot overwrite each other on the server.
  const pickQueue = useRef<Promise<void>>(Promise.resolve());
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handledStart = useRef<number | null>(null);
  const walletRefreshedRace = useRef<string | null>(null);

  const mySide = room?.you ?? "host";
  const theirSide = mySide === "host" ? "guest" : "host";
  const theirName = room ? (theirSide === "host" ? room.host?.name : room.guest?.name) ?? "Player 2" : "Player 2";
  const target = room?.target ?? null;
  const startAt = room?.startAt ?? null;
  const roundMs = room?.roundMs ?? GAME_DURATION_MS;
  const penaltyMs = room?.penaltyMs ?? MISTAKE_TIME_PENALTY_MS;
  const myPicks = room?.picks[mySide] ?? [];
  const theirPicks = room?.picks[theirSide] ?? [];
  const myWrongs = room?.wrongs[mySide] ?? 0;
  const myScore = room?.scores[mySide] ?? 0;
  const theirScore = room?.scores[theirSide] ?? 0;
  const myDrinks = room?.drinks[mySide] ?? 0;
  const myMistakes = myWrongs;
  const ready = Boolean(target && startAt);
  const theyLeft = Boolean(room?.left[theirSide]);
  const iLeft = Boolean(room?.left[mySide]);
  const clock = now + offset;
  const counting = Boolean(ready && startAt && clock < startAt);
  const roundEndsAt = startAt === null ? null : startAt + roundMs;
  const myTimeLeft = roundEndsAt === null ? 0 : timeLeftMs(roundEndsAt, clock, myWrongs * penaltyMs);
  const timeIsUp = Boolean(ready && roundEndsAt !== null && clock >= roundEndsAt);
  // A round ends at 60 seconds or when one player leaves. The highest score
  // takes the round. The server ends the round on the same clock.
  const raceOver = Boolean(ready && (room?.winner || theyLeft || iLeft || timeIsUp));
  const winnerSide: "host" | "guest" | null = room?.winner
    ? room.winner
    : !ready
      ? null
      : theyLeft
        ? mySide
        : iLeft
          ? theirSide
          : raceOver
            ? myScore === theirScore
              ? null
              : myScore > theirScore
                ? mySide
                : theirSide
            : null;
  const draw = Boolean(raceOver && !theyLeft && !iLeft && winnerSide === null);
  const colorFor = (name: string) => togetherColor(name);
  const glassOf = (names: string[]) => names.map((name) => ({ name, color: colorFor(name) }));
  const targetTotal = target?.ingredients.length ?? 0;
  const recipeParts = togetherRecipeParts(target, myPicks);
  const needed = togetherCounts(target);

  const applyRoom = (next: TogetherRoom) => {
    setRoom(next);
    setOffset(next.now - Date.now());
  };

  // Load the room and keep it fresh. Realtime is the fast path; this poll is the fallback.
  useEffect(() => {
    if (!code) return;
    let live = true;
    const pull = () => {
      fetchTogetherRoom(code)
        .then((next) => {
          if (live) applyRoom(next);
        })
        .catch((reason) => {
          if (!live) return;
          // A closed room sends this player back to the menu, not into a loop.
          if (
            reason instanceof TogetherRequestError &&
            (reason.status === 401 || reason.status === 403 || reason.status === 404)
          ) {
            setCode(null);
            setRoom(null);
            setWrong(null);
            setConfirmLeave(false);
          }
          // A missed poll is harmless: the next poll, or the live socket, catches up.
        });
    };
    pull();
    const timer = setInterval(pull, 1500);
    return () => {
      live = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  function handleMessage(message: RealtimeMessage) {
    if (message.type !== "broadcast" || message.event !== "state") return;
    const next = (message.data as { room?: TogetherRoom } | null)?.room;
    if (!next || next.code !== code) return;
    setRoom((prev) => (prev ? { ...prev, ...next, you: prev.you } : prev));
  }
  const messageRef = useRef(handleMessage);
  messageRef.current = handleMessage;

  useEffect(() => {
    if (!code) return;
    const connection = connectRealtime({
      room: `together:${code}`,
      onStatus: setStatus,
      onMessage: (message) => messageRef.current(message),
    });
    connectionRef.current = connection;
    return () => {
      connection.close();
      connectionRef.current = null;
    };
  }, [code]);

  // Closing the tab asks first. The last small request marks this player as
  // gone, so the other phone gets the win even when the tab is shut.
  useEffect(() => {
    if (!code) return;
    const activeCode = code;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onPageHide = (event: PageTransitionEvent) => {
      // A paused page, or a page kept for the back-forward cache, can come back.
      // Only a real close hands the win to the other player.
      if (event.persisted) return;
      // A keepalive request outlives the page, so the other phone learns at once.
      void fetch("/api/together/leave", {
        method: "POST",
        credentials: "same-origin",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: activeCode }),
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [code]);

  // A new round: a new drink, no penalty, no open back-out.
  useEffect(() => {
    if (!startAt || handledStart.current === startAt) return;
    handledStart.current = startAt;
    setWrong(null);
    setMistake(null);
    setError(null);
    setConfirmLeave(false);
    setServing(false);
    setServeFailed(false);
  }, [startAt, room]);

  /* A full glass serves itself. Serving an incomplete glass is an underpour,
     so the same request handles both and the server decides. A failed request
     is tried again, so the player is never stuck with a full glass. */
  async function submitServe(activeCode: string) {
    if (serving) return;
    const expectedRound = room?.roundIndex;
    setServing(true);
    setServeFailed(false);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        const answer = await serveTogetherRace(activeCode, expectedRound);
        applyRoom(answer.room);
        if (!answer.served && answer.mistakeKind && answer.penaltyMs > 0) {
          setWrong(null);
          setMistake(answer.mistakeKind);
          shake();
        }
        setError(null);
        setServing(false);
        return;
      } catch (reason) {
        if (reason instanceof TogetherRequestError && reason.status === 409) {
          setError(reason.message);
          setServing(false);
          return;
        }
        if (attempt === 3) {
          setError("The serve did not go through. Tap Serve early again.");
          setServeFailed(true);
          setServing(false);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  const fullGlass = Boolean(
    ready && room && !raceOver && targetTotal > 0 && myPicks.length >= targetTotal,
  );
  useEffect(() => {
    if (!code || !fullGlass || serving || serveFailed) return;
    void submitServe(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, fullGlass, serving, serveFailed]);

  const racing = ready && !counting && !raceOver && myTimeLeft > 0;

  // The screen clock ticks; the final time still comes from the server.
  useEffect(() => {
    if (!ready || raceOver) return;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [ready, raceOver]);

  useEffect(() => () => {
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
  }, []);

  const shake = () => {
    if (wrongTimer.current) clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => {
      wrongTimer.current = null;
      setWrong(null);
      setMistake(null);
    }, 1300);
  };

  /* The recipe fixes the build order: only the next missing pour counts. A tap
     past the recipe count is an overpour; any other wrong tap is a wrong item.
     Both cost time and points and dump the glass. A full glass serves itself. */
  function pick(tile: TogetherIngredient) {
    if (!code || !room || !racing) return;
    const tappedCode = code;
    const tappedRound = room.roundIndex;
    pickQueue.current = pickQueue.current.then(async () => {
      try {
        const answer = await pickTogetherIngredient(tappedCode, tile.name, tappedRound);
        applyRoom(answer.room);
        if (!answer.correct && answer.penaltyMs > 0) {
          if (answer.mistakeKind !== "underpour") setWrong(tile.name);
          else setWrong(null);
          setMistake(answer.mistakeKind ?? "wrong");
          shake();
        }
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Could not add that ingredient.");
      }
    });
  }

  // Tap the glass button before the glass is full: an underpour mistake.
  function serveEarly() {
    if (!code || !racing || serving || myPicks.length === 0) return;
    void submitServe(code);
  }

  async function create() {
    if (!isSubscriber) {
      onRequestSubscription();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const next = await createTogetherRoom();
      setCode(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not make a room.");
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    if (!isSubscriber) {
      onRequestSubscription();
      return;
    }
    const wanted = joinCode.trim().toUpperCase();
    if (wanted.length !== 4) {
      setError("Type the 4-letter room code.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await joinTogetherRoom(wanted);
      setCode(wanted);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not join that room.");
    } finally {
      setBusy(false);
    }
  }

  async function begin() {
    if (!code) return;
    setBusy(true);
    setError(null);
    try {
      applyRoom(await startTogetherRace(code));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the race.");
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    connectionRef.current?.close();
    connectionRef.current = null;
    setCode(null);
    setRoom(null);
    setWrong(null);
    setConfirmLeave(false);
    setJoinCode("");
    setError(null);
    setStatus("connecting");
    setServing(false);
    setServeFailed(false);
    setMistake(null);
  }

  // Back out through the server, so the other phone learns about it at once.
  async function quitRace() {
    setConfirmLeave(false);
    const activeCode = code;
    if (activeCode) {
      try {
        await leaveTogetherRace(activeCode);
      } catch {
        // A room that is already gone needs no leave.
      }
    }
    leave();
  }

  /* Every way out asks first inside a room. In Competitive Pour, back returns
     to the main game menu; there, back leaves the game. */
  const back = () => {
    // A back step closes an open confirm first, like the Keep racing button.
    if (confirmLeave) {
      setConfirmLeave(false);
      return;
    }
    if (code) {
      setConfirmLeave(true);
      return;
    }
    if (competitive) {
      setCompetitive(false);
      setError(null);
      return;
    }
    onExit();
  };
  // The phone's back step and the browser's back step both ask the game, so a
  // live race never drops on a swipe.
  if (backRef) {
    backRef.current = {
      step: back,
      interceptHistoryBack: () => Boolean(code),
      dismiss: () => {
        if (code) void leaveTogetherRace(code).catch(() => {});
        leave();
      },
    };
  }

  const won = winnerSide === mySide;
  const host = room?.you === "host";
  const resultTitle = iLeft
    ? `${theirName} wins`
    : theyLeft
      ? "You win by default!"
      : draw
        ? "Draw!"
        : won
          ? "You win!"
          : `${theirName} wins`;

  // The server banks each player's final score (the leaver gets nothing). The
  // result shows that score and refreshes the wallet once at the end.
  const onlinePoints = raceOver && room?.guest && !iLeft ? myScore : 0;
  useEffect(() => {
    if (!raceOver || !startAt || !code) return;
    const key = `${code}:${startAt}`;
    if (walletRefreshedRace.current === key) return;
    walletRefreshedRace.current = key;
    onWalletRefresh?.();
  }, [raceOver, startAt, code, onWalletRefresh]);

  // Casual mode runs on this phone. It leaves the two-phone room untouched.
  if (casual) {
    return <TogetherCasual onExit={() => setCasual(false)} backRef={backRef} onEarnScore={onEarnScore} />;
  }

  return (
    <section className="together-screen together-bar" aria-labelledby="together-title">
      <header className="together-heading">
        <button
          type="button"
          className="together-back"
          onClick={back}
          aria-label={code ? "Back to Pour Together" : competitive ? "Back to game menu" : "Back to the recipes"}
        >
          ←
        </button>
        <div>
          <p>Pour</p>
          <h1 id="together-title">Pour Together</h1>
        </div>
        {code ? (
          <span className={status === "connected" ? "together-live on" : "together-live"} title={status === "connected" ? "Live" : "Connecting"}>
            <i aria-hidden="true" />
            {status === "connected" ? "Live" : "Connecting"}
          </span>
        ) : competitive ? (
          <span className="together-live on" title="Competitive Pour">
            <i aria-hidden="true" />
            Competitive
          </span>
        ) : null}
      </header>

      {!code ? (
        competitive ? (
          <div className="together-enter together-competitive">
            <div className="together-hero">
              <svg className="together-bar-hero-bg" viewBox="0 0 360 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <BarBackdrop />
              </svg>
              <span className="together-hero-icon"><SpeedPourIcon size={40} /></span>
              <h2>Competitive Pour</h2>
              <p>Choose your rival: a robot on this phone, or a live player on another phone.</p>
            </div>
            <button
              type="button"
              className="together-casual-card together-robot-card"
              aria-label="Race a robot"
              onClick={() => onSpeedPour?.()}
            >
              <span className="together-casual-icon" aria-hidden="true">
                <RobotIcon size={26} />
              </span>
              <span className="together-casual-copy">
                <strong>Race a robot</strong>
                <small>60-second score rush against a rival bot. Serve the most drinks before time is up.</small>
              </span>
              <span className="together-casual-go" aria-hidden="true">
                Play
              </span>
            </button>
            <section className="together-mode-panel" aria-labelledby="together-live-title">
              <div className="together-mode-head">
                <span className="together-casual-icon" aria-hidden="true">
                  <CheersIcon size={24} />
                </span>
                <span className="together-casual-copy">
                  <strong id="together-live-title">Race a live player</strong>
                  <small>A 60-second score rush. Make a room, then share the code with a friend on another phone.</small>
                </span>
              </div>
              {isSubscriber ? (
                <>
                  <button type="button" className="together-primary together-create-room" onClick={create} disabled={busy}>
                    {busy ? "Making a room…" : "Create a room"}
                  </button>
                  <div className="together-or"><span>or join with a code</span></div>
                  <div className="together-join">
                    <input
                      type="text"
                      inputMode="text"
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={4}
                      placeholder="CODE"
                      aria-label="Room code"
                      value={joinCode}
                      onChange={(event) => setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") void join();
                      }}
                    />
                    <button type="button" onClick={join} disabled={busy || joinCode.length !== 4}>
                      Join
                    </button>
                  </div>
                  <p className="together-note">Both phones open this same site. One player makes a room, then reads the code to the other player.</p>
                </>
              ) : (
                <>
                  <button type="button" className="together-primary together-create-room" onClick={onRequestSubscription}>
                    Unlock live races with Pour Plus
                  </button>
                  <p className="together-note">Live-player rooms are part of Pour Plus. Casual Pour and the robot race stay free.</p>
                </>
              )}
              {error ? <p className="together-error" role="alert">{error}</p> : null}
            </section>
          </div>
        ) : (
          <div className="together-enter">
            <div className="together-hero">
              <svg className="together-bar-hero-bg" viewBox="0 0 360 126" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <BarBackdrop />
              </svg>
              <span className="together-hero-icon"><CheersIcon size={40} /></span>
              <h2>Casual or Competitive Pour</h2>
              <p>Every mode is a 60-second score rush. Serve as many drinks as you can before time runs out.</p>
            </div>
            <button
              type="button"
              className="together-casual-card"
              aria-label="Play Casual Pour"
              onClick={() => setCasual(true)}
            >
              <span className="together-casual-icon" aria-hidden="true">
                <CasualIcon size={26} />
              </span>
              <span className="together-casual-copy">
                <strong>Casual Pour</strong>
                <small>One minute. Serve as many random drinks as you can and score as many points as you can.</small>
              </span>
              <span className="together-casual-go" aria-hidden="true">
                Play
              </span>
            </button>
            <button
              type="button"
              className="together-casual-card together-speed-card"
              aria-label="Play Competitive Pour"
              onClick={() => {
                setError(null);
                setCompetitive(true);
              }}
            >
              <span className="together-casual-icon" aria-hidden="true">
                <SpeedPourIcon size={24} />
              </span>
              <span className="together-casual-copy">
                <strong>Competitive Pour</strong>
                <small>60-second score rush against a robot or a live player. Mistakes cost time and points.</small>
              </span>
              <span className="together-casual-go" aria-hidden="true">
                Play
              </span>
            </button>
          </div>
        )
      ) : (
        <>
          <div className="together-room-bar">
            <span className="together-code-label">Room</span>
            <strong className="together-code">{code}</strong>
            <button
              type="button"
              className="together-leave"
              onClick={() => setConfirmLeave(true)}
              aria-label="Leave the room"
            >
              Leave
            </button>
          </div>

          {!startAt ? (
            <div className="together-lobby">
              <p className="together-eyebrow">Lobby</p>
              <h2>{room?.guest ? "Both players are here" : "Waiting for a friend"}</h2>
              <p className="together-sub">
                {room?.guest ? "The host starts the 60-second round. Both players see the same drink at the same moment." : "Read the room code to your friend. The race starts when they join."}
              </p>
              <div className="together-seats">
                <div className="together-seat filled">
                  <span className="together-seat-dot" />
                  <strong>{room?.host?.name ?? userName}</strong>
                  <small>Host</small>
                </div>
                <div className={room?.guest ? "together-seat filled" : "together-seat"}>
                  <span className="together-seat-dot" />
                  <strong>{room?.guest?.name ?? "Open seat"}</strong>
                  <small>{room?.guest ? "Guest" : "Waiting…"}</small>
                </div>
              </div>
              {room?.you === "host" ? (
                <button type="button" className="together-primary" onClick={begin} disabled={busy || !room?.guest}>
                  {room?.guest ? "Start the race" : "Wait for a friend"}
                </button>
              ) : (
                <p className="together-wait">The host will start the race.</p>
              )}
              <p className="together-note">
                60-second score rush: tap the recipe in order. The first to serve a drink scores it, then a new drink
                starts for both. Wrong ingredients, overpours ({MISTAKE_TIME_PENALTY_MS / 1000} s and {MISTAKE_POINT_PENALTY}{" "}
                points) and underpours (tap Serve early) cost you time and points. Highest score wins.
              </p>
              {error ? <p className="together-error" role="alert">{error}</p> : null}
            </div>
          ) : (
            <>
              <div className="together-race-head">
                <div>
                  <p className="together-eyebrow">Make this drink</p>
                  <h2>{target?.name}</h2>
                  <span className="together-glass-name">
                    {target?.glass}
                    {targetTotal > 0 ? ` · ${targetTotal} ${targetTotal === 1 ? "pour" : "pours"}` : ""}
                  </span>
                </div>
                <div className={counting ? "together-timer waiting" : "together-timer together-live-clock"} aria-live="polite">
                  <strong>
                    {counting
                      ? `${Math.ceil(((startAt ?? 0) - clock) / 1000)}`
                      : raceOver
                        ? "0:00"
                        : formatGameClock(myTimeLeft)}
                  </strong>
                  <small>{counting ? "Get ready" : raceOver ? "Time up" : myTimeLeft > 0 ? "Your time" : "Your time is up"}</small>
                </div>
              </div>

              <div
                className="together-scoreline"
                aria-label={`Score: you ${myScore}, ${theirName} ${theirScore}`}
              >
                <span>You <strong>{myScore}</strong></span>
                <em>·</em>
                <span>{theirName} <strong>{theirScore}</strong></span>
                <small>{myDrinks} {myDrinks === 1 ? "drink" : "drinks"} served</small>
              </div>

              <div className="together-live-glasses">
                <LiveGlass
                  glass={target?.glass ?? "Highball glass"}
                  picks={glassOf(myPicks)}
                  total={targetTotal || 4}
                  name="You"
                  note={`${myPicks.length} of ${targetTotal || 4} · ${myScore} pts`}
                  active
                  onEmpty={racing && myPicks.length > 0 ? serveEarly : undefined}
                  emptyDisabled={busy || serving}
                />
                <LiveGlass
                  glass={target?.glass ?? "Highball glass"}
                  picks={glassOf(theirPicks)}
                  total={targetTotal || 4}
                  name={theirName}
                  note={room?.guest ? `${theirPicks.length} of ${targetTotal || 4} · ${theirScore} pts` : "Not in the room"}
                  active={false}
                />
              </div>

              {raceOver ? (
                <div className={won ? "together-result win" : "together-result"} role="status">
                  <p className="together-eyebrow">{theyLeft || iLeft ? "Race over" : "Time's up"}</p>
                  <h2>{resultTitle}</h2>
                  {theyLeft ? (
                    <p className="together-times">{theirName} left the race.</p>
                  ) : iLeft ? (
                    <p className="together-times">You left the race.</p>
                  ) : (
                    <p className="together-times">
                      You <strong>{myScore}</strong> <span>·</span> {theirName}{" "}
                      <strong>{theirScore}</strong>
                    </p>
                  )}
                  {!iLeft && room?.guest ? (
                    <p className="together-result-stats">
                      {myDrinks} {myDrinks === 1 ? "drink" : "drinks"} served · {myMistakes}{" "}
                      {myMistakes === 1 ? "mistake" : "mistakes"}
                    </p>
                  ) : null}
                  {onlinePoints > 0 ? (
                    <p className="together-points-earned">+{onlinePoints} points</p>
                  ) : iLeft ? (
                    <p className="together-points-earned none">No points for an early exit</p>
                  ) : null}
                  {theyLeft || iLeft || !room?.guest ? (
                    <button type="button" className="together-primary" onClick={() => void quitRace()}>
                      Back to Competitive Pour
                    </button>
                  ) : host ? (
                    <button type="button" className="together-primary" onClick={begin} disabled={busy}>
                      Race again
                    </button>
                  ) : (
                    <p className="together-wait">Wait for {room?.host?.name ?? "the host"} to start again.</p>
                  )}
                </div>
              ) : counting ? (
                <p className="together-ready">Ready… the first pour starts on “go”.</p>
              ) : (
                <>
                  <ol className="together-recipe" aria-label="Build the drink in this order">
                    {recipeParts.map((part, step) => {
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
                  <p className="together-pick-label">
                    {myTimeLeft > 0 ? "Tap them in order. Tap a finished item again to overpour." : "Your time is up. Waiting for the round to end."}
                  </p>
                  <TogetherTileBar
                    picks={myPicks}
                    wrong={wrong}
                    onPick={pick}
                    counts={needed}
                    locked={!racing}
                    className={mistake ? "shake" : undefined}
                  />
                  {serveFailed ? (
                    <button
                      type="button"
                      className="together-primary together-serve-retry"
                      onClick={() => code && void submitServe(code)}
                    >
                      {targetTotal > 0 && myPicks.length >= targetTotal ? "Serve the drink" : "Serve early"}
                    </button>
                  ) : null}
                </>
              )}
              {error ? <p className="together-error" role="alert">{error}</p> : null}
            </>
          )}
        </>
      )}

      {confirmLeave
        ? createPortal(
            <div className="together-scrim" role="dialog" aria-modal="true" aria-labelledby="together-backout-title">
              <div className="together-confirm">
                <h2 id="together-backout-title">Back out?</h2>
                <p>
                  {ready && !raceOver
                    ? `If you leave now, ${theirName} wins by default.`
                    : "Leave this room?"}
                </p>
                <div className="together-confirm-actions">
                  <button type="button" className="together-secondary" onClick={() => setConfirmLeave(false)}>
                    Keep racing
                  </button>
                  <button type="button" className="together-primary" onClick={() => void quitRace()}>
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
