import { useState, type CSSProperties } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Gamepad2,
  Image,
  Martini,
  Shirt,
  Sparkles,
  UserRound,
} from "lucide-react";
import { BartenderAvatar } from "./BartenderAvatar";
import { GLASSES, type GlassId } from "@/lib/glasses";
import { ShopGlass } from "./GlassArt";
import { sampleGlass } from "@/lib/glassFinish";
import { ProfileScene } from "./ProfileScene";
import { ProfileIcon, type ProfileIconId } from "./ProfileIcons";
import {
  SHOP_ITEMS,
  ownsShopItem,
  type ProfileLook,
  type GlassSkinId,
  type ProfileThemeId,
  type ShopItem,
  type ShopKind,
} from "@/lib/shop";
import type { FlairId, OutfitId } from "@/lib/bartender";
import { canAfford, type WalletInfo } from "@/lib/points";

type Equipped = Omit<ProfileLook, "bio">;
const shelves = [
  { kind: "skin", title: "Glass skins", label: "Glasses", Icon: Martini },
  { kind: "flair", title: "Bartender flair", label: "Flair", Icon: Sparkles },
  { kind: "theme", title: "Profile themes", label: "Scenes", Icon: Image },
  { kind: "outfit", title: "Bartender wardrobe", label: "Outfits", Icon: Shirt },
  { kind: "icon", title: "Profile icons", label: "Icons", Icon: UserRound },
] as const;

function Coin() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
      <circle cx="12" cy="13" r="10.5" fill="#bd6024" />
      <circle cx="12" cy="11" r="9.6" stroke="#fff197" strokeWidth="1.8" fill="#ffa922" />
      <circle cx="12" cy="11" r="7.3" fill="#ffca35" stroke="#d87d0c" />
      <path d="M12 4.8L13.7 9l4.1 1-3.2 3 .7 4-3.3-2.1L8.2 17l.8-4-3-3 4.2-1Z" fill="#fff6c5" />
    </svg>
  );
}

export function ShopPreview({
  item,
  equipped,
  shape,
}: {
  item: ShopItem;
  equipped: Equipped;
  shape?: GlassId | undefined;
}) {
  const person = equipped.bartender;
  return (
    <div
      aria-hidden="true"
      className={`market-art market-art-${item.kind} profile-theme-${item.kind === "theme" ? item.refId : "classic"}`}
      style={{ "--item-light": item.accent, "--item-glow": item.glow } as CSSProperties}
    >
      {item.kind === "skin" && <ShopGlass skin={item.refId as GlassSkinId} shape={shape} />}
      {item.kind === "icon" && <ProfileIcon id={item.refId as ProfileIconId} size={94} />}
      {item.kind === "flair" && (
        <BartenderAvatar look={{ ...person, flair: item.refId as FlairId }} size={118} />
      )}
      {item.kind === "outfit" && (
        <BartenderAvatar look={{ ...person, outfit: item.refId as OutfitId }} size={118} />
      )}
      {item.kind === "theme" && (
        <>
          <ProfileScene theme={item.refId as ProfileThemeId} />
          <span className="market-frame">
            <ProfileIcon id={equipped.icon} size={56} bartender={person} />
          </span>
        </>
      )}
    </div>
  );
}

export function TryOn({ item, equipped }: { item: ShopItem; equipped: Equipped }) {
  const [offset, setOffset] = useState(0);
  if (item.kind !== "skin") return <ShopPreview item={item} equipped={equipped} />;
  const start = GLASSES.findIndex((g) => g.id === sampleGlass(item.refId as GlassSkinId));
  const glass = GLASSES[(start + offset) % GLASSES.length]!;
  return (
    <>
      <ShopPreview item={item} equipped={equipped} shape={glass.id} />
      <div className="store-try" aria-label="Preview the design on another glass">
        <button
          type="button"
          aria-label="Previous glass preview"
          onClick={() => setOffset((i) => (i + GLASSES.length - 1) % GLASSES.length)}
        >
          <ChevronLeft size={17} />
        </button>
        <span aria-live="polite">{glass.short}</span>
        <button
          type="button"
          aria-label="Next glass preview"
          onClick={() => setOffset((i) => (i + 1) % GLASSES.length)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </>
  );
}

const filters = ["All", "Can afford", "Owned"] as const;
type Filter = (typeof filters)[number];

export function ShopPanel({
  kind,
  wallet,
  equipped,
  onBuy,
  onEquip,
  onEarn,
  onShelf,
}: {
  kind: ShopKind;
  wallet: WalletInfo;
  equipped: Equipped;
  onBuy: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
  onEarn: () => void;
  onShelf?: ((kind: ShopKind) => void) | undefined;
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const items = SHOP_ITEMS.filter((item) => item.kind === kind);
  const owned = (item: ShopItem) => ownsShopItem(wallet.bought, item.id);
  const current = {
    skin: equipped.glassSkin,
    icon: equipped.icon,
    theme: equipped.theme,
    flair: equipped.bartender.flair,
    outfit: equipped.bartender.outfit,
  };
  const visible = items.filter(
    (item) =>
      filter === "All" ||
      (filter === "Owned" ? owned(item) : !owned(item) && canAfford(wallet.points, item.price)),
  );
  const title = shelves.find((s) => s.kind === kind)!.title;
  const price = Math.min(...items.filter((item) => !owned(item)).map((item) => item.price));
  const count = items.filter(owned).length;
  return (
    <section className="pour-market" aria-label={title + " shop"}>
      <header className="pour-storefront">
        <ProfileScene theme="island" />
        <div className="market-mascot">
          <ShopGlass skin="lucky" />
        </div>
        <div className="store-copy">
          <p>Community</p>
          <h2>Pour Shop</h2>
          <div className="store-purse">
            <strong aria-label={`Your wallet: ${wallet.points} points`}>
              <Coin />
              {wallet.points.toLocaleString()} <span>pts</span>
            </strong>
            <button type="button" onClick={onEarn}>
              <Gamepad2 size={17} /> Earn points
            </button>
          </div>
        </div>
      </header>
      {onShelf && (
        <div className="store-shelves" role="tablist" aria-label="Shop sections">
          {shelves.map(({ kind: id, label, title: description, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === kind}
              aria-label={description}
              title={description}
              onClick={() => onShelf(id)}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="store-catalog">
        <div className="store-tools">
          <div className="store-count">
            <h2 aria-label={title}>{kind === "theme" ? "Profile backgrounds" : title}</h2>
            <span>
              {count}/{items.length} owned
            </span>
          </div>
          <div className="store-filters" role="group" aria-label="Filter items">
            {filters.map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={name === filter}
                onClick={() => setFilter(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="store-empty" role="status">
            <Coins size={30} />
            <p>
              {filter === "Owned"
                ? "You haven’t collected anything on this shelf yet."
                : count === items.length
                  ? "You own everything on this shelf!"
                  : `Earn ${price - wallet.points} more points to unlock your next item.`}
            </p>
            <button type="button" onClick={() => setFilter("All")}>
              Show all
            </button>
            {filter === "Can afford" && count < items.length && (
              <button type="button" onClick={onEarn}>
                Earn points
              </button>
            )}
          </div>
        ) : (
          <div className="store-grid">
            {visible.map((item) => {
              const bought = owned(item),
                active = bought && current[kind] === item.refId;
              const afford = canAfford(wallet.points, item.price);
              return (
                <article
                  key={item.id}
                  data-item={item.id}
                  className={"store-item" + (active ? " is-worn" : "")}
                >
                  <button
                    type="button"
                    className="store-action"
                    disabled={active}
                    title={item.blurb}
                    aria-label={
                      bought
                        ? active
                          ? item.name + " is equipped"
                          : "Equip " + item.name
                        : `Buy ${item.name} for ${item.price} points`
                    }
                    onClick={() => (bought ? onEquip(item) : onBuy(item))}
                  >
                    <ShopPreview item={item} equipped={equipped} />
                    {bought && (
                      <span className="store-owned">
                        <Check size={13} />
                        {active ? "In use" : "Owned"}
                      </span>
                    )}
                    <span className="store-info">
                      <strong>{item.name}</strong>
                      {bought ? (
                        <span className="store-price equip">
                          {active ? (
                            <>
                              <Check size={15} /> Equipped
                            </>
                          ) : (
                            "Equip"
                          )}
                        </span>
                      ) : (
                        <span className={"store-price" + (afford ? "" : " saving")}>
                          <Coin />
                          {item.price}
                          <small>pts</small>
                        </span>
                      )}
                    </span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
