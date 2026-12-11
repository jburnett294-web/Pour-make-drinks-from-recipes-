import type { PlannedDrink } from "./drink-builder";
import type { MixologyAnswer } from "./mixology-assistant";

/** The two helpers: the built-in one, and the online one behind Pour Plus. */
export type AssistantMode = "offline" | "advanced";

/**
 * The phone build has no server, so it must name a public server in
 * VITE_ADVANCED_ASSISTANT_URL at build time. The web build uses its own route.
 */
export function advancedAssistantEndpoint(): string {
  const configured = (import.meta.env["VITE_ADVANCED_ASSISTANT_URL"] as string | undefined)?.trim();
  return configured || "/api/advanced-assistant";
}

export class AdvancedAssistantError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "AdvancedAssistantError";
    this.status = status;
  }
}

function isPlannedPour(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const pour = value as Record<string, unknown>;
  return (
    typeof pour["id"] === "string" &&
    typeof pour["label"] === "string" &&
    typeof pour["color"] === "string" &&
    typeof pour["category"] === "string" &&
    typeof pour["amount"] === "number" &&
    typeof pour["known"] === "boolean"
  );
}

function isPlannedDrink(value: unknown): value is PlannedDrink {
  if (!value || typeof value !== "object") return false;
  const plan = value as Record<string, unknown>;
  const method = plan["method"];
  return (
    typeof plan["name"] === "string" &&
    typeof plan["totalOz"] === "number" &&
    (method === "shake" || method === "stir") &&
    typeof plan["glass"] === "string" &&
    Array.isArray(plan["pours"]) &&
    plan["pours"].every(isPlannedPour) &&
    Array.isArray(plan["steps"]) &&
    plan["steps"].every((step) => typeof step === "string")
  );
}

export function isMixologyAnswer(value: unknown): value is MixologyAnswer {
  if (!value || typeof value !== "object") return false;
  const answer = value as Record<string, unknown>;
  if (typeof answer["message"] !== "string") return false;
  if (answer["kind"] === "question") return true;
  return answer["kind"] === "drink" && typeof answer["note"] === "string" && isPlannedDrink(answer["plan"]);
}

/**
 * Calls the server. The demo keeps Pour Plus in local storage, so this header is
 * only a marker. A real paid release must check a subscription on the server.
 */
export async function requestAdvancedAnswer(
  message: string,
  signal?: AbortSignal,
): Promise<MixologyAnswer> {
  let response: Response;
  try {
    response = await fetch(advancedAssistantEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Pour-Plus": "1" },
      body: JSON.stringify({ message }),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
    if (name === "AbortError") {
      throw new AdvancedAssistantError("The advanced helper took too long. Try again, or use Offline.");
    }
    throw new AdvancedAssistantError("Advanced needs the internet. Check your connection, or use Offline.");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const body = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
    const messageText = body && typeof body["message"] === "string" ? body["message"] : "";
    throw new AdvancedAssistantError(
      messageText ||
        (response.status === 402
          ? "Advanced needs Pour Plus."
          : "Advanced could not answer. Try again, or use Offline."),
      response.status,
    );
  }
  if (!isMixologyAnswer(payload)) {
    throw new AdvancedAssistantError("Advanced sent an answer I could not read. Use Offline.");
  }
  return payload;
}
