import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  Circle,
  Home,
  Monitor,
  Moon,
  RotateCcw,
  Smartphone,
  Square,
  Sun,
  Wifi,
  X,
} from "lucide-react";

import pourLogoMark from "../../../mobile/assets/logo-mark.png";
import pourLogoWordmark from "../../../mobile/assets/logo-wordmark.png";

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 844;
const STATUS_BAR_HEIGHT = 28;
const NAV_BAR_HEIGHT = 44;
const VIEWPORT_HEIGHT = PHONE_HEIGHT - STATUS_BAR_HEIGHT - NAV_BAR_HEIGHT; // 772px
const BEZEL_X = 12;
const BEZEL_TOP = 14;
const BEZEL_BOTTOM = 48;
const FRAME_WIDTH = PHONE_WIDTH + BEZEL_X * 2;
const FRAME_HEIGHT = PHONE_HEIGHT + BEZEL_TOP + BEZEL_BOTTOM;

// Developer tool: how much of a wheel notch the phone page takes. Kept for the tab.
const SCROLL_SPEED_KEY = "pour-scroll-speed";
const DEFAULT_SCROLL_SPEED = 0.5;
const SCROLL_SPEED_MIN = 0.15;
const SCROLL_SPEED_MAX = 1;
// The slider numbers are relative to the old scale: 0.50× now moves the page as 0.15×
// did before, and 1.00× as 0.30× did.
const SCROLL_SPEED_SCALE = 0.3;

const readScrollSpeed = () => {
  if (typeof window === "undefined") return DEFAULT_SCROLL_SPEED;
  try {
    const saved = Number(window.sessionStorage.getItem(SCROLL_SPEED_KEY));
    if (Number.isFinite(saved) && saved >= SCROLL_SPEED_MIN && saved <= SCROLL_SPEED_MAX) {
      return saved;
    }
  } catch {
    // Storage can be blocked. The default still works.
  }
  return DEFAULT_SCROLL_SPEED;
};

// Saved developer tool: the "View as phone" button for a phone-width window.
// Ask in the chat for developer mode to turn it on, and ask again to turn it off.
export const DEVELOPER_MODE = false;

type PhoneScreen = "home" | "launching" | "app" | "recents";

type PhoneFrameProps = {
  iframeSrc: string;
  hasInitialDeepLink?: boolean;
  onSyncSearch?: (search: string) => void;
  desktopView: ReactNode;
};

export function PhoneFrame({
  iframeSrc,
  hasInitialDeepLink = false,
  onSyncSearch,
  desktopView,
}: PhoneFrameProps) {
  // Null lets CSS pick the shell by window width, before any script runs. A click then
  // pins one shell: the phone view, or the app view.
  const [pinned, setPinned] = useState<"frame" | "app" | null>(null);
  // Two gates: the dev server, and the saved developer mode. The phone's own page
  // (?embed=1) renders the app alone, so this chip never shows inside the phone.
  // Both terms are build-time constants, so a production build turns the chip off in
  // the bundle itself instead of hiding it at run time.
  const devTools = import.meta.env.DEV && DEVELOPER_MODE;
  const [scale, setScale] = useState(1);
  const [screen, setScreen] = useState<PhoneScreen>(hasInitialDeepLink ? "launching" : "home");
  const [appMounted, setAppMounted] = useState(hasInitialDeepLink);
  const [bootFading, setBootFading] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [launchCount, setLaunchCount] = useState(hasInitialDeepLink ? 1 : 0);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeSrc, setActiveSrc] = useState(iframeSrc);
  const [prefersDark, setPrefersDark] = useState(false);
  // A page can pin the theme for this phone (the mobile lab's picker does). Null = follow the browser.
  const [pageTheme, setPageTheme] = useState<"dark" | "light" | null>(null);
  const [clockText, setClockText] = useState("10:40");
  const [dateText, setDateText] = useState("Tuesday, Dec 8");
  const [scrollSpeed, setScrollSpeed] = useState(readScrollSpeed);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const hideScrollTimerRef = useRef<number | null>(null);
  const scrollDocsRef = useRef<WeakSet<Document>>(new WeakSet());
  // The wheel handler reads the live scale, so a resize needs no new listener.
  const scaleRef = useRef(1);
  scaleRef.current = scale;
  // The wheel handler reads the live speed, so a new value needs no new listener.
  const scrollSpeedRef = useRef(scrollSpeed);
  scrollSpeedRef.current = scrollSpeed;

  // The first render can run on the server, where storage is not there. Read the saved
  // speed once in the browser, so a reload keeps the value the user set.
  useEffect(() => {
    const saved = readScrollSpeed();
    setScrollSpeed((current) => (current === saved ? current : saved));
  }, []);

  const changeScrollSpeed = (value: number) => {
    const next = Math.min(SCROLL_SPEED_MAX, Math.max(SCROLL_SPEED_MIN, value));
    setScrollSpeed(next);
    try {
      window.sessionStorage.setItem(SCROLL_SPEED_KEY, String(next));
    } catch {
      // Storage can be blocked. The value still applies to this page.
    }
  };

  // The same slider slows the desktop view, which scrolls this page and has no frame to
  // scale. The handler runs only while the app view is the one on screen.
  useEffect(() => {
    if (!devTools) return;
    const doc = document;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaY === 0) return;
      const appShell = doc.querySelector(".pour-app-shell");
      // The shell has no box of its own (display: contents), so read its display value.
      // A hidden shell means the phone view is on screen, and its notch stays as it is.
      if (!appShell || getComputedStyle(appShell).display === "none") return;
      const from = event.target instanceof Element ? event.target : null;
      let scroller: HTMLElement | null = null;
      for (let node = from; node && node !== doc.documentElement; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 1
        ) {
          scroller = node as HTMLElement;
          break;
        }
      }
      if (scroller) {
        const atStart = scroller.scrollTop <= 0;
        const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
        // A list at its end passes the rest of the notch to the page, as the browser does.
        if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) return;
      }
      const target = scroller ?? (doc.scrollingElement as HTMLElement | null);
      if (!target) return;
      const step =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * target.clientHeight
            : event.deltaY;
      event.preventDefault();
      target.scrollTop += step * scrollSpeedRef.current * SCROLL_SPEED_SCALE;
    };
    doc.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => doc.removeEventListener("wheel", onWheel, true);
  }, [devTools]);
  const wheelDocsRef = useRef<WeakSet<Document>>(new WeakSet());
  const launchStartedAtRef = useRef<number>(hasInitialDeepLink ? Date.now() : 0);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: false }),
      );
      setDateText(now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }));
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Follow the browser, unless a page pins the theme (the mobile lab does, see data-pour-theme).
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const value = root.getAttribute("data-pour-theme");
      setPrefersDark(mq.matches);
      setPageTheme(value === "dark" ? "dark" : value === "light" ? "light" : null);
    };
    read();
    mq.addEventListener("change", read);
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-pour-theme"] });
    return () => {
      mq.removeEventListener("change", read);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const updateLayout = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      const availW = Math.max(280, w - 32);
      const availH = Math.max(360, h - 76);
      const nextScale = Math.min(1, availW / FRAME_WIDTH, availH / FRAME_HEIGHT);
      setScale(Number(nextScale.toFixed(4)));
    };

    updateLayout();
    window.addEventListener("resize", updateLayout);
    return () => window.removeEventListener("resize", updateLayout);
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; search?: string } | null;
      if (data?.type === "pour:search" && typeof data.search === "string") {
        onSyncSearch?.(data.search);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSyncSearch]);

  const showScrollThumbForElement = useCallback((target: EventTarget | null, doc: Document) => {
    const se = doc.scrollingElement;
    let scrollTop = 0;
    let scrollHeight = 0;
    let clientHeight = 0;
    let regionTop = 0;
    let regionHeight = VIEWPORT_HEIGHT;
    let right = 3;

    const isDocTarget =
      !target || target === doc || target === doc.documentElement || target === doc.body;

    if (isDocTarget && se) {
      scrollTop = se.scrollTop;
      scrollHeight = se.scrollHeight;
      clientHeight = se.clientHeight;
    } else if (target instanceof Element) {
      scrollTop = target.scrollTop;
      scrollHeight = target.scrollHeight;
      clientHeight = target.clientHeight;
      const rect = target.getBoundingClientRect();
      regionTop = Math.max(0, rect.top);
      regionHeight = Math.max(40, Math.min(VIEWPORT_HEIGHT - regionTop, rect.height));
      right = Math.max(3, PHONE_WIDTH - rect.right + 3);
    }

    // The thumb is painted straight on the element, so scrolling never re-renders
    // the frame. A React update on every scroll event is what made it feel choppy.
    const thumb = thumbRef.current;
    if (!thumb) return;
    if (scrollHeight <= clientHeight + 2) {
      thumb.style.opacity = "0";
      return;
    }

    const trackPadding = 6;
    const trackHeight = Math.max(24, regionHeight - trackPadding * 2);
    const thumbHeight = Math.max(
      28,
      Math.min(trackHeight, (clientHeight / scrollHeight) * trackHeight),
    );
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const thumbTop = regionTop + trackPadding + ratio * (trackHeight - thumbHeight);

    thumb.style.top = `${Math.round(thumbTop)}px`;
    thumb.style.height = `${Math.round(thumbHeight)}px`;
    thumb.style.right = `${Math.round(right)}px`;
    thumb.style.opacity = "1";

    if (hideScrollTimerRef.current !== null) {
      window.clearTimeout(hideScrollTimerRef.current);
    }
    hideScrollTimerRef.current = window.setTimeout(() => {
      thumb.style.opacity = "0";
    }, 750);
  }, []);

  const hideScrollThumb = useCallback(() => {
    if (hideScrollTimerRef.current !== null) {
      window.clearTimeout(hideScrollTimerRef.current);
      hideScrollTimerRef.current = null;
    }
    if (thumbRef.current) thumbRef.current.style.opacity = "0";
  }, []);

  const attachIframeBehavior = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return undefined;

    doc.documentElement.classList.add("phone-sim");

    const styleId = "pour-phone-sim-scrollbar";
    if (!doc.getElementById(styleId) && doc.head) {
      const styleEl = doc.createElement("style");
      styleEl.id = styleId;
      styleEl.textContent = `
        html, body, *, .pour .custom-splashes {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar, .pour .custom-splashes::-webkit-scrollbar {
          width: 0 !important;
          height: 0 !important;
          display: none !important;
        }
      `;
      doc.head.appendChild(styleEl);
    }

    // The phone is drawn smaller than the window, so one wheel notch would move too
    // much of the page. Scale the notch to the frame and slow it down, then keep a list
    // that has reached its end from passing the rest of the scroll to the page.
    if (!wheelDocsRef.current.has(doc)) {
      wheelDocsRef.current.add(doc);
      doc.addEventListener(
        "wheel",
        (event: WheelEvent) => {
          if (event.ctrlKey || event.deltaY === 0) return;
          // The phone is another document, so its nodes are not instances of this page's
          // Element. Test against the phone's own constructor instead.
          const from = event.target && event.target instanceof doc.defaultView!.Element
            ? (event.target as Element)
            : null;
          let scroller: HTMLElement | null = null;
          for (let node = from; node && node !== doc.documentElement; node = node.parentElement) {
            const style = doc.defaultView?.getComputedStyle(node);
            if (!style) break;
            if (
              (style.overflowY === "auto" || style.overflowY === "scroll") &&
              node.scrollHeight > node.clientHeight + 1
            ) {
              scroller = node as HTMLElement;
              break;
            }
          }
          const target = scroller ?? (doc.scrollingElement as HTMLElement | null);
          if (!target) return;
          if (scroller) {
            const atStart = scroller.scrollTop <= 0;
            const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
            if ((event.deltaY < 0 && atStart) || (event.deltaY > 0 && atEnd)) {
              // The list is at its end, so the rest of the notch goes nowhere. This keeps
              // the page behind the list still.
              event.preventDefault();
              return;
            }
          }
          const step =
            event.deltaMode === 1
              ? event.deltaY * 16
              : event.deltaMode === 2
                ? event.deltaY * target.clientHeight
                : event.deltaY;
          event.preventDefault();
          target.scrollTop += step * scaleRef.current * scrollSpeedRef.current * SCROLL_SPEED_SCALE;
        },
        { passive: false, capture: true },
      );
    }

    // One listener per document: onLoad and the effect both call this function.
    if (!scrollDocsRef.current.has(doc)) {
      scrollDocsRef.current.add(doc);
      doc.addEventListener(
        "scroll",
        (event: Event) => showScrollThumbForElement(event.target, doc),
        { passive: true, capture: true },
      );
    }
    return undefined;
  }, [showScrollThumbForElement]);

  useEffect(() => {
    if (!appMounted || !iframeLoaded) return;
    return attachIframeBehavior();
  }, [appMounted, iframeLoaded, reloadKey, attachIframeBehavior]);

  useEffect(() => {
    if (screen !== "launching" || !iframeLoaded) return;

    const elapsed = Date.now() - launchStartedAtRef.current;
    const minBootDuration = 1350;
    const waitMs = Math.max(0, minBootDuration - elapsed);

    let fadeTimer = 0;
    const startFadeTimer = window.setTimeout(() => {
      setBootFading(true);
      fadeTimer = window.setTimeout(() => {
        setScreen("app");
        setBootFading(false);
      }, 520);
    }, waitMs);

    return () => {
      window.clearTimeout(startFadeTimer);
      window.clearTimeout(fadeTimer);
    };
  }, [screen, iframeLoaded]);

  // The lab's theme button paints the mode on this page and on the phone at once.
  const toggleTheme = useCallback(() => {
    const now = pageTheme ?? (prefersDark ? "dark" : "light");
    const next = now === "dark" ? "light" : "dark";
    const paint = (root: HTMLElement) => {
      root.setAttribute("data-pour-theme", next);
      root.classList.toggle("dark", next === "dark");
      root.classList.toggle("light", next === "light");
    };
    paint(document.documentElement);
    const phone = iframeRef.current?.contentDocument?.documentElement;
    if (phone) paint(phone);
  }, [pageTheme, prefersDark]);

  // The phone's frame takes the mode this page shows now, not the one in this page's address:
  // the mobile lab paints light or dark on the page without reloading it.
  const childSrc = useCallback(
    (search: string) => {
      const url = new URL(buildEmbedUrl(search), window.location.origin);
      if (pageTheme) url.searchParams.set("theme", pageTheme);
      return `${url.pathname}${url.search}`;
    },
    [pageTheme],
  );

  const launchPour = useCallback(() => {
    launchStartedAtRef.current = Date.now();
    setBootFading(false);
    setLaunchCount((c) => c + 1);
    if (!appMounted) {
      setActiveSrc(childSrc(window.location.search));
      setIframeLoaded(false);
      setAppMounted(true);
    }
    setScreen("launching");
  }, [appMounted, childSrc]);

  const goHome = useCallback(() => {
    setBootFading(false);
    hideScrollThumb();
    setScreen("home");
  }, [hideScrollThumb]);

  // The dev menu switches format from either view, so one button does both jobs.
  const openDesktopView = useCallback(() => {
    try {
      const frameSearch = iframeRef.current?.contentWindow?.location.search;
      if (typeof frameSearch === "string") onSyncSearch?.(frameSearch);
    } catch {
      // ignore cross-origin check
    }
    setIframeLoaded(false);
    setPinned("app");
  }, [onSyncSearch]);

  const relaunchApp = useCallback(() => {
    if (pinned === "app") {
      window.location.reload();
      return;
    }
    setActiveSrc(childSrc(window.location.search));
    setIframeLoaded(false);
    setAppMounted(true);
    setReloadKey((k) => k + 1);
    launchStartedAtRef.current = Date.now();
    setBootFading(false);
    setLaunchCount((c) => c + 1);
    setScreen("launching");
  }, [pinned, childSrc]);

  const goBack = useCallback(() => {
    if (screen === "recents") {
      setScreen(appMounted ? "app" : "home");
      return;
    }
    if (screen === "launching") {
      goHome();
      return;
    }
    if (screen === "app") {
      try {
        const win = iframeRef.current?.contentWindow;
        const seq = (win?.history.state as { __pourNav?: { seq?: number } } | null)?.__pourNav?.seq ?? 0;
        if (win && (seq > 0 || (win.history.state == null && win.history.length > 1))) {
          win.history.back();
          return;
        }
      } catch {
        // fallback to home
      }
      goHome();
    }
  }, [screen, appMounted, goHome]);

  const toggleRecents = useCallback(() => {
    setScreen((prev) => (prev === "recents" ? (appMounted ? "app" : "home") : "recents"));
  }, [appMounted]);

  const closeAppFromRecents = useCallback(() => {
    setAppMounted(false);
    setIframeLoaded(false);
    setBootFading(false);
    setScreen("home");
  }, []);

  // The page draws both shells, so the first paint is right at every width: CSS shows the
  // app view on a narrow window and the framed phone on a wide one, before any script runs.
  // A click then pins one shell: the phone view on a narrow window, or the desktop view.
  const appShell = pinned === "frame" ? "is-hidden" : pinned === "app" ? "is-shown" : "";
  const frameShell = pinned === "frame" ? "is-shown" : pinned === "app" ? "is-hidden" : "";
  const appView = (
    <div className={`pour-app-shell ${appShell}`}>
      {/* Developer mode shows one menu in both views instead of these chips. */}
      {devTools ? null : (
        <div className="pour-wide-only fixed top-3 right-3 z-50 flex items-center gap-1.5 rounded-xl border border-border bg-card p-1 shadow-md">
          <button
            type="button"
            onClick={() => {
              setActiveSrc(childSrc(window.location.search));
              setIframeLoaded(false);
              setReloadKey((k) => k + 1);
              window.scrollTo(0, 0);
              setPinned(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Phone 390×844
          </button>
          <button
            type="button"
            aria-pressed="true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-semibold text-background"
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop
          </button>
        </div>
      )}
      {desktopView}
    </div>
  );

  const scaledW = Math.round(FRAME_WIDTH * scale);
  const scaledH = Math.round(FRAME_HEIGHT * scale);
  // Pinned theme first, browser setting second.
  const appIsDark = pageTheme ? pageTheme === "dark" : prefersDark;
  const darkChrome = screen !== "app" || appIsDark;

  // One developer menu, drawn once over both views, so the format switch never moves it.
  const devMenu = devTools ? (
    <div
      data-testid="dev-menu"
      className="fixed top-3 right-3 z-50 flex items-center gap-1 rounded-full border border-border bg-card px-1.5 py-1 shadow-lg"
    >
      <div className="flex items-center gap-0.5" role="group" aria-label="Phone or desktop view">
        <button
          type="button"
          title="Phone view"
          aria-pressed={pinned !== "app"}
          onClick={() => setPinned("frame")}
          className={`inline-flex h-6 items-center gap-1 rounded-full px-1.5 text-[11px] font-semibold transition-colors ${
            pinned !== "app"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Smartphone className="h-3 w-3" />
          Phone
        </button>
        <button
          type="button"
          title="Desktop view"
          aria-pressed={pinned === "app"}
          onClick={openDesktopView}
          className={`inline-flex h-6 items-center gap-1 rounded-full px-1.5 text-[11px] font-semibold transition-colors ${
            pinned === "app"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Monitor className="h-3 w-3" />
          Desktop
        </button>
      </div>

      <span aria-hidden="true" className="h-4 w-px bg-border" />

      <button
        type="button"
        title="Go to the phone home screen"
        aria-label="Go to the phone home screen"
        onClick={() => {
          setPinned("frame");
          goHome();
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        title="Relaunch app"
        aria-label="Relaunch app"
        onClick={relaunchApp}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>

      {/* Switches the phone and the lab page between light and dark. */}
      <button
        type="button"
        title={`Switch to ${appIsDark ? "light" : "dark"} mode`}
        aria-label={`Switch to ${appIsDark ? "light" : "dark"} mode`}
        onClick={toggleTheme}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {appIsDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </button>

      {/* Sets how far one wheel notch scrolls the phone page. Kept for this tab. */}
      <label
        title="Scroll speed, kept for this tab"
        className="inline-flex h-6 items-center gap-1 rounded-full pr-1 text-[10px] font-semibold text-muted-foreground"
      >
        <input
          type="range"
          min={SCROLL_SPEED_MIN}
          max={SCROLL_SPEED_MAX}
          step={0.05}
          value={scrollSpeed}
          onChange={(event) => changeScrollSpeed(Number(event.currentTarget.value))}
          aria-label="Scroll speed"
          className="h-4 w-11 cursor-pointer accent-primary"
        />
        <span className="w-6 text-right text-[10px] tabular-nums text-foreground">
          {scrollSpeed.toFixed(2)}×
        </span>
      </label>
    </div>
  ) : null;

  return (
    <>
      {devMenu}
      {appView}
      <div
        className={`pour-frame-shell ${frameShell} flex h-dvh w-full flex-col items-center justify-center gap-2.5 overflow-hidden bg-background px-4 py-2.5 select-none ${
          devTools ? "pt-16" : ""
        }`}
      >
      {devTools ? null : (
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
          <button
            type="button"
            aria-pressed="true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1 text-xs font-semibold text-background"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Phone 390×844
          </button>
          <button
            type="button"
            onClick={openDesktopView}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <Monitor className="h-3.5 w-3.5" />
            Desktop
          </button>
        </div>

        <button
          type="button"
          title="Go to phone home screen"
          onClick={goHome}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        >
          <Home className="h-3.5 w-3.5" />
          Home
        </button>

        <button
          type="button"
          title="Relaunch app"
          aria-label="Relaunch app"
          onClick={relaunchApp}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
      )}

      <div
        className="relative shrink-0"
        style={{
          width: `${scaledW}px`,
          height: `${scaledH}px`,
        }}
      >
        <div
          className="relative origin-top-left rounded-[44px] bg-[#14161a] shadow-[0_24px_60px_rgba(0,0,0,0.42)] ring-1 ring-white/15"
          style={{
            width: `${FRAME_WIDTH}px`,
            height: `${FRAME_HEIGHT}px`,
            padding: `${BEZEL_TOP}px ${BEZEL_X}px ${BEZEL_BOTTOM}px`,
            transform: `scale(${scale})`,
          }}
        >
          <div
            className="relative flex flex-col overflow-hidden rounded-[32px] bg-[#0d1520] ring-1 ring-white/10"
            style={{
              width: `${PHONE_WIDTH}px`,
              height: `${PHONE_HEIGHT}px`,
            }}
          >
            {/* Status Bar */}
            <header
              className={`relative z-30 flex shrink-0 items-center justify-between px-5 text-[11px] font-semibold transition-colors duration-300 ${
                darkChrome
                  ? screen === "app"
                    ? "bg-background text-white"
                    : "bg-[#0d1520] text-white"
                  : "bg-background text-foreground"
              }`}
              style={{ height: `${STATUS_BAR_HEIGHT}px` }}
            >
              <span className="tabular-nums tracking-tight">{clockText}</span>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1/2 flex h-4 w-22 -translate-x-1/2 items-center justify-end rounded-full bg-black px-2 ring-1 ring-white/10"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#1a2838]" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="flex items-end gap-[1.5px]" aria-hidden="true">
                  <i className="block h-1 w-[2px] rounded-full bg-current opacity-85" />
                  <i className="block h-1.5 w-[2px] rounded-full bg-current opacity-90" />
                  <i className="block h-2 w-[2px] rounded-full bg-current opacity-95" />
                  <i className="block h-2.5 w-[2px] rounded-full bg-current" />
                </span>
                <Wifi className="h-3 w-3" />
                <span
                  aria-hidden="true"
                  className="inline-flex items-center rounded-[3px] border border-current/60 px-[1.5px] py-[1px]"
                >
                  <i className="block h-1.5 w-3 rounded-[1px] bg-current" />
                </span>
              </div>
            </header>

            {/* Main Phone Screen Area */}
            <div
              className="relative w-full overflow-hidden"
              style={{ height: `${VIEWPORT_HEIGHT}px` }}
            >
              {/* Phone Home Screen */}
              <div
                aria-hidden={screen !== "home"}
                className={`absolute inset-0 flex flex-col justify-between px-6 pt-10 pb-6 transition-all duration-300 ${
                  screen === "home"
                    ? "pointer-events-auto scale-100 opacity-100"
                    : "pointer-events-none scale-95 opacity-0"
                }`}
                style={{
                  background:
                    "radial-gradient(circle at 22% 18%, rgba(158, 201, 91, 0.2), transparent 46%), radial-gradient(circle at 82% 72%, rgba(56, 178, 172, 0.2), transparent 52%), linear-gradient(165deg, #0d1520 0%, #132433 52%, #0d1922 100%)",
                }}
              >
                <div>
                  <div className="mb-10 text-center text-white">
                    <div className="text-[3.3rem] leading-none font-bold tracking-tight tabular-nums">
                      {clockText}
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-white/75">{dateText}</p>
                  </div>

                  <div className="grid grid-cols-4 gap-x-4 gap-y-6">
                    <button
                      type="button"
                      onClick={launchPour}
                      className="group flex flex-col items-center gap-1.5 focus:outline-none"
                    >
                      <span className="flex h-16 w-16 items-center justify-center bg-transparent transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                        <img
                          src={pourLogoMark}
                          alt="Pour"
                          className="h-full w-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
                        />
                      </span>
                      <span className="text-xs font-medium tracking-tight text-white drop-shadow">
                        Pour
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-3">
                  <p className="text-xs font-medium text-white/60">
                    Tap Pour to view the app launch animation
                  </p>
                  <div className="flex w-full items-center justify-center gap-6 rounded-[26px] border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-md">
                    <button
                      type="button"
                      onClick={launchPour}
                      aria-label="Open Pour from dock"
                      className="flex h-12 w-12 items-center justify-center bg-transparent transition-transform duration-150 hover:scale-105 active:scale-95"
                    >
                      <img
                        src={pourLogoMark}
                        alt="Pour"
                        className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Running Pour App Iframe */}
              {appMounted ? (
                <div
                  className={`absolute inset-0 bg-background transition-all duration-300 ${
                    screen === "app" || screen === "launching"
                      ? "pointer-events-auto scale-100 opacity-100"
                      : "pointer-events-none scale-95 opacity-0"
                  }`}
                >
                  <iframe
                    key={reloadKey}
                    ref={iframeRef}
                    title="Pour mobile phone simulator"
                    src={activeSrc}
                    onLoad={() => {
                      setIframeLoaded(true);
                      attachIframeBehavior();
                    }}
                    className="block h-full w-full border-0 bg-background"
                  />

                  {/* True Mobile Overlay Scrollbar Indicator */}
                  <div
                    ref={thumbRef}
                    aria-hidden="true"
                    data-dark={darkChrome ? "true" : "false"}
                    className="pour-scroll-thumb pointer-events-none absolute z-40 w-[3px] rounded-full opacity-0 transition-opacity duration-300"
                  />
                </div>
              ) : null}

              {/* Pour Boot Launch Animation */}
              {screen === "launching" ? (
                <div
                  key={`boot-${launchCount}`}
                  className="absolute inset-0 z-40 grid place-items-center bg-[#0d1520] transition-opacity duration-500 ease-out"
                  style={{
                    opacity: bootFading ? 0 : 1,
                    animation: "pour-phone-open 240ms cubic-bezier(.2,.9,.25,1) both",
                  }}
                >
                  <div className="relative grid justify-items-center gap-5">
                    {/* A soft green light behind the lime, so it sits on the screen. */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-11 h-[264px] w-[264px] rounded-full"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(158,201,91,0.20), rgba(158,201,91,0) 74%)",
                      }}
                    />
                    <img
                      src={pourLogoMark}
                      alt=""
                      className="relative block h-24 w-24 object-contain"
                      style={{
                        animation: "pour-boot-pop 800ms cubic-bezier(.22,.9,.28,1) both",
                      }}
                    />
                    <img
                      src={pourLogoWordmark}
                      alt="Pour"
                      className="relative block h-auto w-[196px] object-contain"
                      style={{
                        animation:
                          "pour-boot-rise 620ms cubic-bezier(.22,.9,.28,1) 220ms both",
                      }}
                    />
                    <div className="relative h-[3px] w-[128px] overflow-hidden rounded-full bg-white/14">
                      <span
                        className="block h-full w-[42%] rounded-full"
                        style={{
                          background: "linear-gradient(90deg, #7fb544, #b6dd63)",
                          animation: "pour-boot-fill 1100ms ease-in-out infinite",
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Recents / App Switcher */}
              {screen === "recents" ? (
                <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#0b131d]/92 px-6 backdrop-blur-xl">
                  {appMounted ? (
                    <div className="w-full max-w-[270px] overflow-hidden rounded-3xl border border-white/15 bg-[#14202e] shadow-2xl">
                      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-white">
                          <img src={pourLogoMark} alt="" className="h-5 w-5" />
                          <span>Pour</span>
                        </div>
                        <button
                          type="button"
                          aria-label="Close Pour"
                          onClick={closeAppFromRecents}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScreen("app")}
                        className="flex w-full flex-col items-center justify-center gap-3 bg-[#0d1520] px-6 py-14 text-center transition-colors hover:bg-[#111d2b]"
                      >
                        <img
                          src={pourLogoMark}
                          alt="Pour preview"
                          className="h-20 w-20 object-contain"
                        />
                        <span className="text-xs font-medium text-white/75">Tap to resume</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-center text-white/70">
                      <p className="text-sm font-semibold text-white">No recent apps</p>
                      <p className="mt-1 text-xs">Tap Home and launch Pour</p>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Bottom On-Screen Phone Navigation Bar (Back, Home, Recents) */}
            <nav
              aria-label="Phone navigation buttons"
              className={`relative z-30 flex shrink-0 items-center justify-around border-t transition-colors duration-300 ${
                darkChrome
                  ? screen === "app"
                    ? "border-border bg-background text-white/80"
                    : "border-white/10 bg-[#0d1520] text-white/80"
                  : "border-border bg-background text-foreground/75"
              }`}
              style={{ height: `${NAV_BAR_HEIGHT}px` }}
            >
              <button
                type="button"
                aria-label="Back button"
                title="Back"
                onClick={goBack}
                className="inline-flex h-9 w-16 items-center justify-center rounded-full transition-colors hover:bg-current/10 active:scale-90"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Home button"
                title="Home"
                onClick={goHome}
                className="inline-flex h-9 w-16 items-center justify-center rounded-full transition-colors hover:bg-current/10 active:scale-90"
              >
                <Circle className="h-4 w-4 stroke-[2.4]" />
              </button>
              <button
                type="button"
                aria-label="Recent apps button"
                title="Recent apps"
                onClick={toggleRecents}
                className="inline-flex h-9 w-16 items-center justify-center rounded-full transition-colors hover:bg-current/10 active:scale-90"
              >
                <Square className="h-3.5 w-3.5 stroke-[2.4]" />
              </button>
            </nav>
          </div>

          {/* Hardware Bezel Home Button */}
          <div className="flex h-[48px] items-center justify-center">
            <button
              type="button"
              aria-label="Physical home button"
              title="Home"
              onClick={goHome}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#0b0d10] shadow-inner transition-transform hover:border-white/35 active:scale-92"
            >
              <span className="h-3 w-3 rounded-[4px] border border-white/40" />
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function buildEmbedUrl(searchStr: string): string {
  const params = new URLSearchParams(searchStr);
  params.set("embed", "1");
  const query = params.toString();
  return query ? `/?${query}` : "/?embed=1";
}
