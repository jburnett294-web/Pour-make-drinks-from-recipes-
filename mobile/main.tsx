// The phone build has no router or server: it mounts the Pour screen straight away.
import { Component, StrictMode, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import { BOOT_HTML } from "virtual:pour-boot";
import { PourApp } from "@/components/pour/PourApp";
import { AccountGate } from "@/components/pour/AccountGate";
import { Welcome } from "@/components/pour/Welcome";
import { DEFAULT_FILTER, PLAYGROUND_DRINK, cleanSearch } from "@/lib/pour-view";

// A render error must not leave a blank screen on a phone.
class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("Pour failed to render", error);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="pour-crash" role="alert">
          <h1>Pour hit a problem</h1>
          <p>Reload the app to try again.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const params = new URLSearchParams(window.location.search);
const search = cleanSearch(params.get("drink"), params.get("filter"));

// A fresh start can ask for a game screen by name, such as when the standalone
// Speed Pour page exits to the game selection screen. Read it once, then take
// it out of the address so a reload returns to the normal start.
type BootGame = "together" | "speed-pour" | "competitive";
const gameParam = params.get("game");
const bootGame: BootGame | null =
  gameParam === "together" || gameParam === "speed-pour" || gameParam === "competitive"
    ? gameParam
    : null;
if (bootGame) {
  params.delete("game");
  const query = params.toString();
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}

const root = createRoot(document.getElementById("root")!);

// The APK is already on the phone, so it goes straight to the app. The web build
// asks about the app first; Capacitor adds this object only in the native app.
const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
const nativeApp = Boolean(
  capacitor && (typeof capacitor.isNativePlatform === "function" ? capacitor.isNativePlatform() : true),
);

function AppRoot({ drink, filter }: { drink: string; filter: string }) {
  // A game link skips the landing page and goes straight to the account gate.
  const [browsing, setBrowsing] = useState(nativeApp || Boolean(bootGame));
  const [pendingGame, setPendingGame] = useState<BootGame | null>(null);
  if (!browsing) {
    return (
      <Welcome
        onContinue={() => setBrowsing(true)}
        onSpeedPour={() => {
          setPendingGame("competitive");
          setBrowsing(true);
        }}
      />
    );
  }
  return (
    <AccountGate>
      <PourApp
        drinkId={drink}
        filter={filter}
        initialGame={pendingGame ?? bootGame}
        onPick={(id) => go(id, filter)}
        onHome={() => go(PLAYGROUND_DRINK, filter)}
        onFilter={(next) => go(next === DEFAULT_FILTER ? PLAYGROUND_DRINK : drink, next)}
      />
    </AccountGate>
  );
}

const go = (drink: string, filter: string) => {
  const next = cleanSearch(drink, filter);
  // Defaults stay out of the address, so the playground is simply "/".
  const query = [next.drink ? `drink=${encodeURIComponent(next.drink)}` : "", next.filter ? `filter=${encodeURIComponent(next.filter)}` : ""]
    .filter(Boolean)
    .join("&");
  window.history.replaceState(window.history.state, "", query ? `?${query}` : window.location.pathname);
  render(next.drink ?? "", next.filter ?? DEFAULT_FILTER);
};

const render = (drink: string, filter: string) => {
  root.render(
    <StrictMode>
      <AppErrorBoundary>
        <AppRoot drink={drink} filter={filter} />
      </AppErrorBoundary>
    </StrictMode>,
  );
};

// The start-up screen belongs to the installed app. The web page goes straight
// to the welcome screen, with no lime loading sprite.
if (nativeApp) {
  const boot = document.createElement("div");
  boot.innerHTML = `${BOOT_HTML}`;
  // Append the whole start-up screen, so nothing in it is left behind.
  document.body.append(...Array.from(boot.childNodes));
  const bootStartedAt = Date.now();
  const finishBoot = () => {
    const screen = document.getElementById("pour-boot");
    if (!screen) return;
    // Hold the screen until the word mark has come in, so no animation is cut short.
    const wait = Math.max(0, 1100 - (Date.now() - bootStartedAt));
    window.setTimeout(() => {
      screen.classList.add("done");
      window.setTimeout(() => {
        screen.remove();
        document.documentElement.classList.remove("pour-booting");
      }, 600);
    }, wait);
  };
  if (document.readyState === "complete") finishBoot();
  else window.addEventListener("load", finishBoot);
} else {
  document.documentElement.classList.remove("pour-booting");
}

render(search.drink ?? PLAYGROUND_DRINK, search.filter ?? DEFAULT_FILTER);
