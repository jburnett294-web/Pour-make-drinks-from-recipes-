import { useCallback, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { PhoneFrame } from "@/components/pour/PhoneFrame";
import { PourApp } from "@/components/pour/PourApp";
import { DEFAULT_FILTER, PLAYGROUND_DRINK, type PourSearch, cleanSearch } from "@/lib/pour-view";

type Theme = "dark" | "light";
type RouteSearch = PourSearch & { embed?: string; theme?: Theme };

function buildEmbedUrl(searchStr: string): string {
  const params = new URLSearchParams(searchStr);
  params.set("embed", "1");
  const query = params.toString();
  return query ? `/?${query}` : "/?embed=1";
}

const title = "Pour - Drinks from recipes (Alpha Build v1.2)";
const description =
  "Pick a drink, add each ingredient and watch the glass fill. Cocktails, limeades, wellness drinks and community recipes, step by step.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): RouteSearch => {
    const base = cleanSearch(search["drink"], search["filter"]);
    // The router reads a bare "1" in the address as the number 1, so compare as text.
    const embed = String(search["embed"]) === "1" ? { embed: "1" } : {};
    // A pinned theme stays in the URL, so the page and its frames open in it.
    const raw = search["theme"];
    const theme: { theme?: Theme } = raw === "dark" || raw === "light" ? { theme: raw } : {};
    return { ...base, ...embed, ...theme };
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { drink = PLAYGROUND_DRINK, filter = DEFAULT_FILTER, embed, theme } = Route.useSearch();
  const navigate = Route.useNavigate();
  const isEmbed = embed === "1";

  const withEmbed = useCallback(
    (next: PourSearch): RouteSearch => ({
      ...next,
      ...(isEmbed ? { embed: "1" } : {}),
      ...(theme ? { theme } : {}),
    }),
    [isEmbed, theme],
  );

  useEffect(() => {
    if (!isEmbed) return;
    document.documentElement.classList.add("phone-sim");
    return () => {
      document.documentElement.classList.remove("phone-sim");
    };
  }, [isEmbed]);

  useEffect(() => {
    if (!isEmbed || window.parent === window) return;
    const synced = cleanSearch(drink, filter);
    const params = new URLSearchParams();
    if (synced.drink) params.set("drink", synced.drink);
    if (synced.filter) params.set("filter", synced.filter);
    const query = params.toString();
    window.parent.postMessage(
      { type: "pour:search", search: query ? `?${query}` : "" },
      window.location.origin,
    );
  }, [drink, filter, isEmbed]);

  const handleSyncSearch = useCallback(
    (searchStr: string) => {
      const params = new URLSearchParams(searchStr);
      const next = cleanSearch(params.get("drink"), params.get("filter"));
      void navigate({ to: ".", search: next, replace: true, resetScroll: false });
    },
    [navigate],
  );

  const pourApp = (
    <PourApp
      drinkId={drink}
      filter={filter}
      onPick={(id) => void navigate({ to: ".", search: withEmbed(cleanSearch(id, filter)) })}
      // Backing out always lands on the Pour Playground: the address bar names no drink.
      onHome={() =>
        void navigate({ to: ".", search: withEmbed(cleanSearch(PLAYGROUND_DRINK, filter)) })
      }
      onFilter={(next) =>
        void navigate({
          to: ".",
          search: withEmbed(cleanSearch(drink, next)),
          replace: true,
          resetScroll: false,
        })
      }
      // Opening the app, or coming back after a long absence, lands on the book.
      onRecipes={() =>
        void navigate({
          to: ".",
          search: withEmbed(cleanSearch(PLAYGROUND_DRINK, "all")),
          replace: true,
          resetScroll: false,
        })
      }
    />
  );

  if (isEmbed) {
    return pourApp;
  }

  const initialParams = new URLSearchParams();
  if (drink !== PLAYGROUND_DRINK) initialParams.set("drink", drink);
  if (filter !== DEFAULT_FILTER) initialParams.set("filter", filter);
  if (theme) initialParams.set("theme", theme);
  const hasInitialDeepLink = drink !== PLAYGROUND_DRINK || filter !== DEFAULT_FILTER;

  return (
    <PhoneFrame
      iframeSrc={buildEmbedUrl(initialParams.toString())}
      hasInitialDeepLink={hasInitialDeepLink}
      onSyncSearch={handleSyncSearch}
      desktopView={pourApp}
    />
  );
}
