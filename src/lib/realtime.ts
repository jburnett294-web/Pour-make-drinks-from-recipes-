// A typed copy of the generated Freebuff Sites realtime client.
// The ticket endpoint re-authorizes every connection, so no key lives here.

export type RealtimeMember = { connectionId: string; userId: string; data: unknown };
export type RealtimeReady = {
  type: "ready";
  room: string;
  userId: string;
  connectionId: string;
  expiresAt: number;
  expiresInMs: number;
};
export type RealtimeBroadcast = {
  type: "broadcast";
  event: string;
  data: unknown;
  userId: string | null;
  connectionId: string | null;
};
export type RealtimePresence = { type: "presence"; members: RealtimeMember[] };
export type RealtimeMessage = RealtimeReady | RealtimeBroadcast | RealtimePresence;
export type RealtimeStatus = "connecting" | "connected" | "disconnected" | "unauthorized" | "closed";

type Wire = {
  type?: string;
  members?: RealtimeMember[];
  member?: RealtimeMember;
  [key: string]: unknown;
};

export type RealtimeOptions = {
  ticketUrl?: string;
  room: string;
  onMessage?: (message: RealtimeMessage) => void;
  onStatus?: (status: RealtimeStatus) => void;
  websocketUrl?: (url: string) => string;
};

export function connectRealtime({
  ticketUrl = "/api/realtime/ticket",
  room,
  onMessage = () => {},
  onStatus = () => {},
  websocketUrl = (url) => url,
}: RealtimeOptions) {
  const endpoint = new URL(ticketUrl, window.location.href);
  if (endpoint.origin !== window.location.origin) {
    throw new Error("The realtime ticket endpoint must be same-origin.");
  }
  let socket: WebSocket | undefined;
  let timer: number | undefined;
  let renewal: number | undefined;
  let stopped = false;
  let retry = 0;
  let pending: AbortController | undefined;
  const members = new Map<string, RealtimeMember>();
  const encoder = new TextEncoder();

  function send(message: object) {
    if (socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 64 * 1024) return false;
    try {
      const payload = JSON.stringify(message);
      if (encoder.encode(payload).length > 16 * 1024) return false;
      socket.send(payload);
      return true;
    } catch {
      return false;
    }
  }

  const retire = (connection?: WebSocket) => {
    window.clearTimeout(renewal);
    renewal = undefined;
    if (!connection) return;
    connection.onmessage = connection.onclose = connection.onerror = null;
    if (socket === connection) socket = undefined;
    try {
      connection.close(1000, "Authorization renewal");
    } catch {
      // The socket was already gone.
    }
  };

  const schedule = () => {
    window.clearTimeout(timer);
    if (stopped) return;
    const delay = Math.min(30_000, 500 * 2 ** Math.min(retry++, 6)) * (0.5 + Math.random());
    timer = window.setTimeout(() => {
      timer = undefined;
      open();
    }, delay);
  };

  async function open() {
    if (stopped || pending) return;
    onStatus("connecting");
    const controller = new AbortController();
    pending = controller;
    const timeout = window.setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room }),
        signal: controller.signal,
      });
      if (stopped) return;
      if (response.status === 401 || response.status === 403) {
        stopped = true;
        onStatus("unauthorized");
        return;
      }
      if (!response.ok) throw new Error("Ticket request failed.");
      const ticket = (await response.json()) as { websocketUrl: string };
      if (stopped) return;
      const connection = new WebSocket(websocketUrl(ticket.websocketUrl));
      socket = connection;
      connection.onmessage = ({ data }) => {
        if (stopped || socket !== connection) return;
        let message: Wire;
        try {
          message = JSON.parse(String(data)) as Wire;
        } catch {
          return;
        }
        if (message.type === "ready") {
          retry = 0;
          members.clear();
          window.clearTimeout(renewal);
          const expiresInMs = Number.isFinite(message["expiresInMs"])
            ? Math.max(1_000, Math.min(300_000, message["expiresInMs"] as number))
            : 300_000;
          const delay = Math.max(250, expiresInMs - 500 - Math.random() * 500);
          renewal = window.setTimeout(() => {
            if (stopped || socket !== connection) return;
            retire(connection);
            open();
          }, delay);
          onStatus("connected");
        }
        if (message.type === "presence") {
          members.clear();
          for (const member of message.members ?? []) members.set(member.connectionId, member);
        }
        if (message.type === "presence_update" && message.member) {
          members.set(message.member.connectionId, message.member);
          onMessage({ type: "presence", members: [...members.values()] });
          return;
        }
        onMessage(message as RealtimeMessage);
      };
      connection.onclose = () => {
        if (stopped || socket !== connection) return;
        retire(connection);
        onStatus("disconnected");
        schedule();
      };
      connection.onerror = () => {
        if (stopped || socket !== connection) return;
        retire(connection);
        onStatus("disconnected");
        schedule();
      };
    } catch {
      if (!stopped) {
        onStatus("disconnected");
        schedule();
      }
    } finally {
      window.clearTimeout(timeout);
      if (pending === controller) pending = undefined;
    }
  }

  open();

  return {
    broadcast(event: string, data: unknown) {
      return send({ type: "broadcast", event, data });
    },
    presence(data: unknown) {
      return send({ type: "presence", data });
    },
    close() {
      stopped = true;
      window.clearTimeout(timer);
      pending?.abort();
      retire(socket);
      onStatus("closed");
    },
  };
}
