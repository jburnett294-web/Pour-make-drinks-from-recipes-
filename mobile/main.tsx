// The phone build has no router or server: it mounts the Pour screen straight away.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import { BOOT_HTML } from "virtual:pour-boot";
import { PourApp } from "@/components/pour/PourApp";
import { DEFAULT_FILTER, PLAYGROUND_DRINK, cleanSearch } from "@/lib/pour-view";

const params = new URLSearchParams(window.location.search);
const search = cleanSearch(params.get("drink"), params.get("filter"));
const root = createRoot(document.getElementById("root")!);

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
      <PourApp
        drinkId={drink}
        filter={filter}
        onPick={(id) => go(id, filter)}
        onHome={() => go(PLAYGROUND_DRINK, filter)}
        onFilter={(next) => go(next === DEFAULT_FILTER ? PLAYGROUND_DRINK : drink, next)}
      />
    </StrictMode>,
  );
};

// The start-up screen, drawn before the app's own first frame and faded out once it is up.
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

render(search.drink ?? PLAYGROUND_DRINK, search.filter ?? DEFAULT_FILTER);
