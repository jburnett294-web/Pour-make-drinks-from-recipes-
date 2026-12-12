import { createFileRoute } from "@tanstack/react-router";

import { askAdvancedAssistant, type AdvancedContext } from "@/server/advanced-assistant";
import type {
  AssistantCupPreference,
  AssistantDrinkSnapshot,
  AssistantHistoryTurn,
  AssistantMode,
} from "@/lib/assistant-types";
import { GLASSES } from "@/lib/glasses";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Pour-Plus",
  "Access-Control-Max-Age": "86400",
};

const VALID_MODES = new Set<AssistantMode>(["any", "zero-proof", "cocktail", "cafe", "wellness"]);
const VALID_CUPS = new Set<string>(["auto", ...GLASSES.map((g) => g.label)]);

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function parseContext(raw: Record<string, unknown>): AdvancedContext {
  const mode =
    typeof raw["mode"] === "string" && VALID_MODES.has(raw["mode"] as AssistantMode)
      ? (raw["mode"] as AssistantMode)
      : "any";

  const preferredGlass =
    typeof raw["preferredGlass"] === "string" && VALID_CUPS.has(raw["preferredGlass"])
      ? (raw["preferredGlass"] as AssistantCupPreference)
      : "auto";

  const history: AssistantHistoryTurn[] = [];
  if (Array.isArray(raw["history"])) {
    for (const entry of raw["history"].slice(-6)) {
      if (!entry || typeof entry !== "object") continue;
      const item = entry as Record<string, unknown>;
      const role = item["role"] === "assistant" ? "assistant" : item["role"] === "user" ? "user" : null;
      const text = typeof item["text"] === "string" ? item["text"].trim().slice(0, 280) : "";
      if (!role || !text) continue;
      const drinkName =
        typeof item["drinkName"] === "string" ? item["drinkName"].trim().slice(0, 48) : undefined;
      history.push({ role, text, ...(drinkName ? { drinkName } : {}) });
    }
  }

  let currentDrink: AssistantDrinkSnapshot | null = null;
  if (raw["currentDrink"] && typeof raw["currentDrink"] === "object") {
    const cur = raw["currentDrink"] as Record<string, unknown>;
    const name = typeof cur["name"] === "string" ? cur["name"].trim().slice(0, 48) : "";
    const glass = typeof cur["glass"] === "string" ? cur["glass"].trim().slice(0, 40) : "";
    const method = cur["method"] === "shake" ? "shake" : cur["method"] === "stir" ? "stir" : null;
    if (name && glass && method && Array.isArray(cur["pours"])) {
      const pours = cur["pours"]
        .slice(0, 12)
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
        .map((p) => ({
          label: typeof p["label"] === "string" ? p["label"].trim().slice(0, 48) : "",
          amount: typeof p["amount"] === "number" && Number.isFinite(p["amount"]) ? p["amount"] : 1,
          category: typeof p["category"] === "string" ? p["category"].trim().slice(0, 24) : "other",
        }))
        .filter((p) => p.label.length > 0 && p.amount > 0);
      if (pours.length) {
        currentDrink = { name, glass, method, pours };
      }
    }
  }

  return { mode, preferredGlass, history, currentDrink };
}

export const Route = createFileRoute("/api/advanced-assistant")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        // The app's Pour Plus state is a demo in local storage. This header only
        // blocks casual calls; a real paid release needs a server-checked account.
        if (request.headers.get("x-pour-plus") !== "1") {
          return json({ error: "pour_plus_required", message: "Advanced needs Pour Plus." }, 402);
        }

        let body: unknown = null;
        try {
          body = await request.json();
        } catch {
          return json({ error: "invalid_request", message: "Send a drink request." }, 400);
        }
        const record =
          body && typeof body === "object" ? (body as Record<string, unknown>) : null;
        const message =
          record && typeof record["message"] === "string" ? record["message"].trim() : "";
        if (!message) {
          return json({ error: "invalid_request", message: "Tell me what drink you want to make first." }, 400);
        }
        if (message.length > 600) {
          return json({ error: "invalid_request", message: "Keep your drink description under 600 characters." }, 400);
        }

        const context = record ? parseContext(record) : {};
        const result = await askAdvancedAssistant(message, { context });
        if (!result.ok) return json({ error: result.code, message: result.message }, result.status);
        return json(result.answer, 200);
      },
    },
  },
});
