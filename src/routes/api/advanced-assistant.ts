import { createFileRoute } from "@tanstack/react-router";

import { askAdvancedAssistant } from "@/server/advanced-assistant";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Pour-Plus",
  "Access-Control-Max-Age": "86400",
};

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
        const message =
          body && typeof body === "object" && typeof (body as { message?: unknown }).message === "string"
            ? (body as { message: string }).message.trim()
            : "";
        if (!message) {
          return json({ error: "invalid_request", message: "Tell me what you have first." }, 400);
        }
        if (message.length > 500) {
          return json({ error: "invalid_request", message: "Keep the request short." }, 400);
        }

        const result = await askAdvancedAssistant(message);
        if (!result.ok) return json({ error: result.code, message: result.message }, result.status);
        return json(result.answer, 200);
      },
    },
  },
});
