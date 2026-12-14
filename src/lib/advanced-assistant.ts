import type { PlannedDrink } from "./drink-builder";
import type {
  AssistantRequestPayload,
  MixologyAnswer,
} from "./assistant-types";

/** The public server for the phone build, which has no API of its own. */
const PHONE_ADVANCED_URL =
  "https://ais-pre-c6evly7c3y3yiv7ync6tny-251596281500.us-west2.run.app/api/advanced-assistant";

/** The live drink service. It answers until the new server holds its own AI key. */
const PUBLIC_ASSISTANT_URL =
  "https://pour-advanced-ai-3t28t6-preview.freebuff.site/api/advanced-assistant";

/** True inside the Android app: it loads from https://localhost and has no server. */
function inPhoneShell(): boolean {
  return (
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    window.location.hostname === "localhost"
  );
}

/**
 * The phone build has no server, so it calls the public server set in
 * VITE_ADVANCED_ASSISTANT_URL at build time, or the public phone address.
 * The web build uses its own /api route.
 */
export function advancedAssistantEndpoint(): string {
  const configured = (import.meta.env["VITE_ADVANCED_ASSISTANT_URL"] as string | undefined)?.trim();
  if (configured) return configured;
  if (inPhoneShell()) return PHONE_ADVANCED_URL;
  return "/api/advanced-assistant";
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
  input: string | AssistantRequestPayload,
  signal?: AbortSignal,
): Promise<MixologyAnswer> {
  const payloadBody: AssistantRequestPayload =
    typeof input === "string" ? { message: input } : input;

  const endpoint = advancedAssistantEndpoint();
  const send = (url: string) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Pour-Plus": "1" },
      body: JSON.stringify(payloadBody),
      ...(signal ? { signal } : {}),
    });

  let response: Response;
  try {
    response = await send(endpoint);
    // A signed-in server without its AI key says so. The public service still answers,
    // so a two-person test keeps the drink maker until the key is added.
    const unreachable = [502, 503, 504, 522].includes(response.status);
    if (unreachable && endpoint !== PUBLIC_ASSISTANT_URL) {
      response = await send(PUBLIC_ASSISTANT_URL);
    }
  } catch (error) {
    const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
    if (name === "AbortError") {
      throw new AdvancedAssistantError("The AI drink maker took too long. Try again.");
    }
    throw new AdvancedAssistantError("AI drink maker needs an internet connection. Check your connection and try again.");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const body = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
    const messageText = body && typeof body["message"] === "string" ? body["message"] : "";
    throw new AdvancedAssistantError(
      messageText ||
        (response.status === 402
          ? "Advanced needs Pour Plus."
          : response.status === 401 || response.status === 403
            ? "Sign in to use the AI drink maker."
          : "The AI drink maker could not answer right now. Try again."),
      response.status,
    );
  }
  if (!isMixologyAnswer(payload)) {
    throw new AdvancedAssistantError("Received an unexpected drink format. Try rephrasing your request.");
  }
  return payload;
}
