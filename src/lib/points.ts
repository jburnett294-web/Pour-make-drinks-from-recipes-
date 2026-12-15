// The Pour points economy. Play games to earn points, then spend them in the
// community market. Every community recipe costs the same, and the whole price
// goes to the recipe's maker.
//
// The server keeps the same numbers in app-site/worker.js, so keep them in step.

/** What one community recipe costs, in points. */
export const RECIPE_PRICE = 100;

/** Points for each way to earn them. A recipe costs ten casual drinks or two online wins. */
export const POINTS = {
  casual: 10,
  "casual-perfect": 15,
  "robot-win": 25,
  "robot-loss": 5,
  "online-win": 50,
  "online-loss": 15,
} as const;

export type EarnKind = keyof typeof POINTS;

/** The plain name of each reward, for the wallet history and tests. */
export const EARN_LABEL: Record<EarnKind, string> = {
  casual: "Casual Pour",
  "casual-perfect": "Casual Pour, perfect",
  "robot-win": "Robot race win",
  "robot-loss": "Robot race finish",
  "online-win": "Online race win",
  "online-loss": "Online race finish",
};

/** The points one reward pays. */
export function pointsFor(kind: EarnKind): number {
  return POINTS[kind];
}

/** A finished casual drink earns the perfect reward when every tap was right. */
export function casualKind(wrongTaps: number): EarnKind {
  return wrongTaps === 0 ? "casual-perfect" : "casual";
}

export function canAfford(points: number, price: number = RECIPE_PRICE): boolean {
  return points >= price;
}

/** How many more points are needed before a recipe can be bought. */
export function pointsShort(points: number, price: number = RECIPE_PRICE): number {
  return Math.max(0, price - Math.max(0, Math.floor(points)));
}

/** The wallet of one person: balance, the recipes they bought, and where points came from. */
export type WalletInfo = {
  points: number;
  bought: string[];
  fromGames: number;
  fromSales: number;
};

export function emptyWallet(): WalletInfo {
  return { points: 0, bought: [], fromGames: 0, fromSales: 0 };
}

/** Points from a finished game go into the wallet and count as game earnings. */
export function walletAfterEarn(wallet: WalletInfo, kind: EarnKind): WalletInfo {
  const earned = pointsFor(kind);
  return {
    points: wallet.points + earned,
    bought: wallet.bought,
    fromGames: wallet.fromGames + earned,
    fromSales: wallet.fromSales,
  };
}

/** Final points from a one-minute round go into the wallet as game earnings. */
export function walletAfterScore(wallet: WalletInfo, points: number): WalletInfo {
  const earned = Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0;
  return {
    points: wallet.points + earned,
    bought: wallet.bought,
    fromGames: wallet.fromGames + earned,
    fromSales: wallet.fromSales,
  };
}

/** One recipe bought with points. Null when it is already owned or costs too much. */
export function walletAfterBuy(
  wallet: WalletInfo,
  drinkId: string,
  price: number = RECIPE_PRICE,
): WalletInfo | null {
  if (wallet.bought.includes(drinkId) || !canAfford(wallet.points, price)) return null;
  return {
    points: wallet.points - price,
    bought: [...wallet.bought, drinkId],
    fromGames: wallet.fromGames,
    fromSales: wallet.fromSales,
  };
}

/** A short unique id for one game reward, so a retry never pays twice. */
export function newEventId(prefix: string, random: () => number = Math.random): string {
  const roll = Math.floor(random() * 36 ** 6)
    .toString(36)
    .padStart(6, "0");
  return `${prefix}-${Date.now().toString(36)}-${roll}`;
}

export const WALLET_POINTS_KEY = "pourPoints";
export const WALLET_BOUGHT_KEY = "pourBought";
export const WALLET_GAMES_KEY = "pourPointsGames";
export const WALLET_SALES_KEY = "pourPointsSales";

function whole(value: string | null): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

/** A guest keeps their wallet in this browser. */
export function loadGuestWallet(): WalletInfo {
  try {
    const box = typeof window === "undefined" ? null : window.localStorage;
    if (!box) return emptyWallet();
    let parsed: unknown = [];
    try {
      parsed = JSON.parse(box.getItem(WALLET_BOUGHT_KEY) || "[]");
    } catch {
      parsed = [];
    }
    return {
      points: whole(box.getItem(WALLET_POINTS_KEY)),
      bought: Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [],
      fromGames: whole(box.getItem(WALLET_GAMES_KEY)),
      fromSales: whole(box.getItem(WALLET_SALES_KEY)),
    };
  } catch {
    return emptyWallet();
  }
}

export function saveGuestWallet(wallet: WalletInfo): void {
  try {
    const box = typeof window === "undefined" ? null : window.localStorage;
    if (!box) return;
    box.setItem(WALLET_POINTS_KEY, String(wallet.points));
    box.setItem(WALLET_BOUGHT_KEY, JSON.stringify(wallet.bought));
    box.setItem(WALLET_GAMES_KEY, String(wallet.fromGames));
    box.setItem(WALLET_SALES_KEY, String(wallet.fromSales));
  } catch {
    // The wallet still shows for this visit.
  }
}
