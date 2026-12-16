import type { CSSProperties } from "react";

import { BartenderAvatar } from "./BartenderAvatar";
import { GlassIcon } from "./GlassShape";
import { ProfileIcon, type ProfileIconId } from "./ProfileIcons";
import {
  SHOP_ITEMS,
  glassSkinById,
  ownsShopItem,
  type GlassSkinId,
  type ProfileThemeId,
  type ShopItem,
  type ShopKind,
} from "@/lib/shop";
import type { BartenderLook, FlairId, OutfitId } from "@/lib/bartender";
import { canAfford, type WalletInfo } from "@/lib/points";

function ShopCoin() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.22" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7.2v9.6M9.4 9.6c0-1 1.1-1.7 2.6-1.7s2.6.7 2.6 1.7-1 1.6-2.6 2-2.6 1-2.6 2 1.1 1.7 2.6 1.7 2.6-.7 2.6-1.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function skinLabel(item: ShopItem): string {
  return glassSkinById(item.refId as GlassSkinId).name;
}

const SHOP_TITLE: Record<ShopKind, string> = {
  skin: "Glass skins",
  icon: "Custom profile icons",
  theme: "Profile themes",
  flair: "Bartender flair",
  outfit: "Bartender wardrobe",
};

const SHOP_BLURB: Record<ShopKind, string> = {
  skin: "Dress every glass in the bar. A skin changes the glass lines and tint.",
  icon: "Pick a new badge for your profile. Your icon follows you on every menu.",
  theme: "Give your profile its own bar mood. Other people see it when they open your card.",
  flair: "Add flair to your bartender and your profile. Wear one look at a time.",
  outfit: "Buy new clothes for your bartender. The Standard Tuxedo and Vest Uniform are free in the bartender creator.",
};

export function ShopPanel({
  kind,
  wallet,
  equipped,
  onBuy,
  onEquip,
}: {
  kind: ShopKind;
  wallet: WalletInfo;
  equipped: { icon: ProfileIconId; theme: ProfileThemeId; glassSkin: GlassSkinId; bartender: BartenderLook };
  onBuy: (item: ShopItem) => void;
  onEquip: (item: ShopItem) => void;
}) {
  const items = SHOP_ITEMS.filter((item) => item.kind === kind);

  return (
    <section className="shop-panel" aria-label={`${SHOP_TITLE[kind]} shop`}>
      <div className="shop-panel-head">
        <div>
          <h2>{SHOP_TITLE[kind]}</h2>
          <p>{SHOP_BLURB[kind]}</p>
        </div>
        <span className="shop-balance">
          <ShopCoin /> {wallet.points} points
        </span>
      </div>

      <div className="shop-grid">
        {items.map((item) => {
          const owned = ownsShopItem(wallet.bought, item.id);
          const isEquipped =
            (item.kind === "skin" && item.refId === equipped.glassSkin) ||
            (item.kind === "icon" && item.refId === equipped.icon) ||
            (item.kind === "theme" && item.refId === equipped.theme) ||
            (item.kind === "flair" && item.refId === equipped.bartender.flair) ||
            (item.kind === "outfit" && item.refId === equipped.bartender.outfit);
          const affordable = canAfford(wallet.points, item.price);
          return (
            <article
              key={item.id}
              className={`shop-card shop-card-${item.kind}${owned ? " owned" : ""}${isEquipped ? " equipped" : ""}`}
              data-item={item.id}
            >
              {item.kind === "skin" ? (
                <div
                  className="shop-preview skin-preview"
                  data-skin={item.refId}
                  style={{ "--shop-accent": item.accent, "--shop-glow": item.glow } as CSSProperties}
                >
                  <GlassIcon glass="cocktail" size={62} />
                  <small>{skinLabel(item)}</small>
                </div>
              ) : null}
              {item.kind === "icon" ? (
                <div
                  className="shop-preview icon-preview"
                  style={{ "--shop-accent": item.accent, "--shop-glow": item.glow } as CSSProperties}
                >
                  <ProfileIcon id={item.refId as ProfileIconId} size={64} />
                </div>
              ) : null}
              {item.kind === "flair" ? (
                <div
                  className="shop-preview icon-preview flair-preview"
                  style={{ "--shop-accent": item.accent, "--shop-glow": item.glow } as CSSProperties}
                >
                  <BartenderAvatar
                    look={{ ...equipped.bartender, flair: item.refId as FlairId }}
                    size={64}
                  />
                </div>
              ) : null}
              {item.kind === "outfit" ? (
                <div
                  className="shop-preview icon-preview outfit-preview"
                  style={{ "--shop-accent": item.accent, "--shop-glow": item.glow } as CSSProperties}
                >
                  <BartenderAvatar
                    look={{ ...equipped.bartender, outfit: item.refId as OutfitId }}
                    size={64}
                  />
                </div>
              ) : null}
              {item.kind === "theme" ? (
                <div
                  className={`shop-preview theme-preview profile-theme-${item.refId}`}
                  data-theme={item.refId}
                  style={{ "--shop-accent": item.accent, "--shop-glow": item.glow } as CSSProperties}
                >
                  <span className="theme-preview-avatar">
                    <ProfileIcon id={equipped.icon} size={34} bartender={equipped.bartender} />
                  </span>
                  <span className="theme-preview-copy">
                    <strong>Your name</strong>
                    <small>Profile preview</small>
                  </span>
                </div>
              ) : null}

              <div className="shop-card-copy">
                <h3>{item.name}</h3>
                <p>{item.blurb}</p>
              </div>

              <div className="shop-card-foot">
                {owned ? (
                  <>
                    <span className="shop-owned-tag">Owned</span>
                    <button
                      type="button"
                      className={isEquipped ? "shop-equip on" : "shop-equip"}
                      disabled={isEquipped}
                      aria-pressed={isEquipped}
                      aria-label={isEquipped ? `${item.name} is equipped` : `Equip ${item.name}`}
                      onClick={() => onEquip(item)}
                    >
                      {isEquipped ? "Equipped" : "Equip"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={affordable ? "shop-buy" : "shop-buy short"}
                    aria-label={`Buy ${item.name} for ${item.price} points`}
                    onClick={() => onBuy(item)}
                  >
                    <ShopCoin />
                    <span>{item.price} points</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
