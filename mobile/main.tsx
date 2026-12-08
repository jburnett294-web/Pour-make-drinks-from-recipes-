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
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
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
document.body.appendChild(boot.firstElementChild!);
const finishBoot = () => {
  const screen = document.getElementById("pour-boot");
  if (!screen) return;
  screen.classList.add("done");
  window.setTimeout(() => screen.remove(), 600);
};
if (document.readyState === "complete") window.setTimeout(finishBoot, 700);
else window.addEventListener("load", () => window.setTimeout(finishBoot, 700));

render(search.drink ?? PLAYGROUND_DRINK, search.filter ?? DEFAULT_FILTER);
