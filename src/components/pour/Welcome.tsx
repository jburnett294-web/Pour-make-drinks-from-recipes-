import { useId } from "react";

import { glassById, liquidClipPath } from "@/lib/glasses";
import { GlassOutline, glassStyle } from "./GlassShape";

/** The latest public APK sits beside the site, so the download stays on this host. */
const APP_DOWNLOAD = "/pour-alpha-1.0-polish.apk";

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 20h16" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12h16" />
      <path d="m14 6 6 6-6 6" />
    </svg>
  );
}

/** The drink in the phone, drawn with the real coupe bowl so the liquid follows the glass. */
function PhoneGlass() {
  const shape = glassById("coupe");
  const clipId = `welcome-liquid-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div className="welcome-glass" style={{ aspectRatio: shape.aspect, ...glassStyle(shape) }}>
      <svg width="0" height="0" className="welcome-clip" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={liquidClipPath(shape)} transform="scale(0.01)" />
          </clipPath>
        </defs>
      </svg>
      <div
        className="welcome-liquid"
        style={{
          top: `${shape.rim}%`,
          height: `${shape.floor - shape.rim}%`,
          clipPath: `url(#${clipId})`,
        }}
      >
        <div className="welcome-pour">
          <span style={{ background: "oklch(0.7 0.14 18)" }} />
          <span style={{ background: "oklch(0.87 0.07 205)" }} />
          <span style={{ background: "oklch(0.84 0.13 118)" }} />
          <span style={{ background: "oklch(0.9 0.09 95)" }} />
        </div>
      </div>
      <GlassOutline glass="coupe" part="line" className="welcome-glass-line" />
    </div>
  );
}

/**
 * The first page on the web. The APK is not asked about its own app, so the phone
 * build skips this page at start-up.
 */
export function Welcome({ onContinue, onSpeedPour }: { onContinue: () => void; onSpeedPour?: (() => void) | undefined }) {
  return (
    <main className="welcome">
      <div className="welcome-inner">
        <section className="welcome-copy">
          <header className="welcome-brand">
            <span className="welcome-mark" aria-hidden="true">
              P
            </span>
            <span className="welcome-word">Pour</span>
            <span className="welcome-tagline">Drinks from recipes</span>
          </header>

          <p className="welcome-eyebrow">
            <span aria-hidden="true" /> Alpha 1.0
          </p>
          <h1>
            Take the <span className="welcome-accent">bar</span>
            <br />
            with you.
          </h1>
          <p className="welcome-lead">
            Get Pour for your phone, or keep mixing in the browser. Same recipes and games.
          </p>

          <div className="welcome-actions">
            <a className="welcome-primary" href={APP_DOWNLOAD} download="pour-alpha-1.0.apk">
              <DownloadIcon />
              Download the app
            </a>
            <button className="welcome-secondary" type="button" onClick={onContinue}>
              Keep using the browser
              <ArrowIcon />
            </button>
          </div>
          <p className="welcome-meta">Android 8.0 or newer · The browser is always up to date.</p>
          <p className="welcome-playtest">
            <em className="welcome-playtest-badge">New game test</em>
            {onSpeedPour ? (
              <button type="button" onClick={onSpeedPour}>
                Competitive Pour <i aria-hidden="true">→</i>
              </button>
            ) : (
              <a href="/?game=competitive">
                Competitive Pour <i aria-hidden="true">→</i>
              </a>
            )}
          </p>
        </section>

        <div className="welcome-art" aria-hidden="true">
          <div className="welcome-glow" />
          <span className="welcome-chip welcome-chip-lime">
            <i /> Lime juice
          </span>
          <span className="welcome-chip welcome-chip-mint">
            <i /> Mint
          </span>
          <span className="welcome-chip welcome-chip-soda">
            <i /> Soda water
          </span>

          <div className="welcome-phone">
            <span className="welcome-phone-notch" />
            <div className="welcome-phone-screen">
              <div className="welcome-phone-status">
                <span>9:41</span>
                <span className="welcome-phone-status-icons">
                  <i />
                  <i />
                  <i />
                </span>
              </div>

              <div className="welcome-phone-head">
                <span className="welcome-pill">
                  <span /> Pour Together
                </span>
                <strong>Lime Spritz</strong>
              </div>

              <PhoneGlass />

              <div className="welcome-phone-timer">
                <span>Your time</span>
                <strong>00:12.4</strong>
              </div>

              <div className="welcome-steps">
                <span className="done">
                  <i style={{ background: "oklch(0.84 0.13 118)" }} /> Lime juice <b>✓</b>
                </span>
                <span>
                  <i style={{ background: "oklch(0.87 0.07 205)" }} /> Soda water <b>Next</b>
                </span>
              </div>
              <p className="welcome-phone-note">First to serve wins.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
