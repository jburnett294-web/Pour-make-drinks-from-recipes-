import { useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

import { BartenderAvatar } from "./BartenderAvatar";
import {
  BACKDROP_GRADIENT,
  BARTENDER_EXPRESSIONS,
  BARTENDER_EYE_STYLES,
  BARTENDER_FACES,
  BARTENDER_FACIAL_HAIR,
  BARTENDER_FLAIR,
  BARTENDER_GLASSES,
  BARTENDER_OUTFITS,
  BARTENDER_PRESENTATIONS,
  DEFAULT_BARTENDER_LOOK,
  EYE_GRADIENT,
  HAIR_GRADIENT,
  SKIN_GRADIENT,
  defaultHairFor,
  hairStylesFor,
  flairById,
  gradientColor,
  gradientCss,
  outfitById,
  sameBartenderLook,
  type BartenderLook,
} from "@/lib/bartender";
import { ownsShopItem, shopItemId } from "@/lib/shop";

const GROUPS = [
  { id: "character", label: "Character" },
  { id: "face", label: "Face" },
  { id: "hair", label: "Hair" },
  { id: "outfit", label: "Outfit" },
] as const;

type GroupId = (typeof GROUPS)[number]["id"];

function Row({
  id,
  title,
  value,
  children,
}: {
  id: string;
  title: string;
  value?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section className="bartender-row" aria-labelledby={`bartender-${id}-title`}>
      <div className="bartender-row-head">
        <h3 id={`bartender-${id}-title`}>{title}</h3>
        {value ? <span>{value}</span> : null}
      </div>
      <div className="bartender-row-body">{children}</div>
    </section>
  );
}

function OptionCard({
  active,
  ariaLabel,
  badge,
  locked = false,
  name,
  plain = true,
  preview,
  title,
  onClick,
}: {
  active: boolean;
  ariaLabel: string;
  badge?: string | undefined;
  locked?: boolean | undefined;
  name: string;
  plain?: boolean | undefined;
  preview: ReactNode;
  title?: string | undefined;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`bartender-option bartender-visual-option${plain ? " bartender-plain-option" : ""}${active ? " active" : ""}${locked ? " locked" : ""}`}
      aria-label={ariaLabel}
      aria-pressed={active}
      title={title ?? name}
      onClick={onClick}
    >
      <span className="bartender-visual-preview" aria-hidden="true">
        {preview}
      </span>
      <span className="bartender-visual-name">{name}</span>
      {badge ? <span className="bartender-visual-badge">{badge}</span> : null}
    </button>
  );
}

function GradientSlider({
  label,
  tone,
  stops,
  onChange,
}: {
  label: string;
  tone: number;
  stops: readonly string[];
  onChange: (tone: number) => void;
}) {
  const hex = gradientColor(stops, tone);
  return (
    <div className="bartender-slider">
      <div className="bartender-slider-info">
        <span className="bartender-slider-value">
          <i style={{ background: hex }} aria-hidden="true" />
          {hex}
        </span>
        <span className="bartender-slider-scale" aria-hidden="true">
          Slide for <b>101 fine color steps</b>
        </span>
      </div>
      <input
        type="range"
        className="bartender-slider-input"
        min={0}
        max={100}
        step={1}
        value={tone}
        aria-label={label}
        aria-valuetext={hex}
        style={{ "--ba-track": gradientCss(stops) } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function BartenderCreator({
  look,
  savedLook,
  justSaved,
  bought,
  onChange,
  onSave,
  onOpenFlairShop,
  onOpenWardrobeShop,
}: {
  look: BartenderLook;
  savedLook: BartenderLook;
  justSaved?: boolean | undefined;
  bought: string[];
  onChange: (look: BartenderLook) => void;
  onSave: () => void;
  onOpenFlairShop: () => void;
  onOpenWardrobeShop: () => void;
}) {
  const [group, setGroup] = useState<GroupId>("character");
  const idBase = useId();
  const activeFlair = flairById(look.flair);
  const activeOutfit = outfitById(look.outfit);
  const dirty = !sameBartenderLook(look, savedLook);
  const saveStatus = dirty
    ? "Unsaved changes. Tap Save bartender to keep this look."
    : justSaved
      ? "Saved! Your new bartender is on your profile."
      : "Saved. Your bartender matches your profile.";
  const hairOptions = hairStylesFor(look.presentation);
  const activeHair = hairOptions.some((style) => style.id === look.hair)
    ? look.hair
    : defaultHairFor(look.presentation);
  const labelFor = <T extends string>(options: { id: T; name: string }[], id: T) =>
    options.find((entry) => entry.id === id)?.name ?? "";
  const preview = (patch: Partial<BartenderLook>): BartenderLook => ({ ...look, ...patch });

  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, current: GroupId) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = GROUPS.findIndex((entry) => entry.id === current);
    const lastIndex = GROUPS.length - 1;
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? lastIndex
          : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + GROUPS.length) % GROUPS.length;
    const next = GROUPS[nextIndex]!;
    setGroup(next.id);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [nextIndex]?.focus();
  };

  return (
    <section className="bartender-studio" aria-label="Bartender creator">
      <div className="bartender-sticky">
        <div className="bartender-stage">
          <div className={`bartender-stage-avatar bartender-flair-${look.flair}`} aria-hidden="true">
            <BartenderAvatar look={look} size={188} />
          </div>
          <div className="bartender-stage-copy">
            <div className="bartender-stage-top">
              <p className="bartender-kicker">Your bartender</p>
              <div className="bartender-stage-actions">
                <button
                  type="button"
                  className="bartender-reset"
                  aria-label="Reset bartender to default"
                  onClick={() => onChange({ ...DEFAULT_BARTENDER_LOOK })}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className={dirty ? "bartender-save ready" : "bartender-save"}
                  aria-label="Save bartender"
                  disabled={!dirty}
                  onClick={onSave}
                >
                  {dirty ? "Save bartender" : "Saved"}
                </button>
              </div>
            </div>
            <h2>Bartender creator</h2>
            <p className="bartender-stage-help">
              Pick a category below. Tap Save bartender to keep this look on your profile.
            </p>
            <p
              className={dirty ? "bartender-save-status dirty" : "bartender-save-status saved"}
              role="status"
              aria-live="polite"
            >
              {saveStatus}
            </p>
          </div>
        </div>

        <div className="bartender-tabs" role="tablist" aria-label="Customization category">
          {GROUPS.map((item) => {
            const active = group === item.id;
            return (
              <button
                key={item.id}
                id={`${idBase}-tab-${item.id}`}
                type="button"
                role="tab"
                className={active ? "bartender-tab active" : "bartender-tab"}
                aria-selected={active}
                aria-controls={`${idBase}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setGroup(item.id)}
                onKeyDown={(event) => handleTabKey(event, item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${idBase}-panel`}
        role="tabpanel"
        aria-labelledby={`${idBase}-tab-${group}`}
        className="bartender-table bartender-category-panel"
        data-group={group}
      >
        {group === "character" ? (
          <>
            <Row
              id="presentation"
              title="Bartender"
              value={labelFor(BARTENDER_PRESENTATIONS, look.presentation)}
            >
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Bartender">
                {BARTENDER_PRESENTATIONS.map((option) => {
                  const nextOutfit =
                    look.outfit === "tuxedo" || look.outfit === "vest"
                      ? option.defaultOutfit
                      : look.outfit;
                  const nextHair = hairStylesFor(option.id).some((style) => style.id === look.hair)
                    ? look.hair
                    : defaultHairFor(option.id);
                  const candidate: BartenderLook = {
                    ...look,
                    presentation: option.id,
                    outfit: nextOutfit,
                    hair: nextHair,
                  };
                  const active = option.id === look.presentation;
                  return (
                    <OptionCard
                      key={option.id}
                      active={active}
                      ariaLabel={`Bartender: ${option.name}`}
                      name={option.name}
                      preview={<BartenderAvatar look={candidate} size={100} variant="bust" />}
                      onClick={() => onChange(candidate)}
                    />
                  );
                })}
              </div>
            </Row>

            <Row id="face" title="Face shape" value={labelFor(BARTENDER_FACES, look.face)}>
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Face">
                {BARTENDER_FACES.map((option) => {
                  const active = option.id === look.face;
                  return (
                    <OptionCard
                      key={option.id}
                      active={active}
                      ariaLabel={`Face: ${option.name}`}
                      name={option.name}
                      preview={<BartenderAvatar look={preview({ face: option.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, face: option.id })}
                    />
                  );
                })}
              </div>
            </Row>

            <Row id="skin-color" title="Skin color">
              <GradientSlider
                label="Skin color"
                tone={look.skinTone}
                stops={SKIN_GRADIENT}
                onChange={(skinTone) => onChange({ ...look, skinTone })}
              />
            </Row>

            <Row id="backdrop-color" title="Backdrop color">
              <GradientSlider
                label="Backdrop color"
                tone={look.backdropTone}
                stops={BACKDROP_GRADIENT}
                onChange={(backdropTone) => onChange({ ...look, backdropTone })}
              />
            </Row>
          </>
        ) : null}

        {group === "face" ? (
          <>
            <Row id="eyes" title="Eyes" value={labelFor(BARTENDER_EYE_STYLES, look.eyes)}>
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Eyes">
                {BARTENDER_EYE_STYLES.map((style) => {
                  const active = style.id === look.eyes;
                  return (
                    <OptionCard
                      key={style.id}
                      active={active}
                      ariaLabel={`Eyes: ${style.name}`}
                      name={style.name}
                      preview={<BartenderAvatar look={preview({ eyes: style.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, eyes: style.id })}
                    />
                  );
                })}
              </div>
            </Row>

            <Row id="eye-color" title="Eye color">
              <GradientSlider
                label="Eye color"
                tone={look.eyeTone}
                stops={EYE_GRADIENT}
                onChange={(eyeTone) => onChange({ ...look, eyeTone })}
              />
            </Row>

            <Row
              id="expression"
              title="Expression"
              value={labelFor(BARTENDER_EXPRESSIONS, look.expression)}
            >
              <div
                className="bartender-options bartender-visual-options"
                role="group"
                aria-label="Expression"
              >
                {BARTENDER_EXPRESSIONS.map((option) => {
                  const active = option.id === look.expression;
                  return (
                    <OptionCard
                      key={option.id}
                      active={active}
                      ariaLabel={`Expression: ${option.name}`}
                      name={option.name}
                      preview={<BartenderAvatar look={preview({ expression: option.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, expression: option.id })}
                    />
                  );
                })}
              </div>
            </Row>

            <Row id="glasses" title="Glasses" value={labelFor(BARTENDER_GLASSES, look.glasses)}>
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Glasses">
                {BARTENDER_GLASSES.map((option) => {
                  const active = option.id === look.glasses;
                  return (
                    <OptionCard
                      key={option.id}
                      active={active}
                      ariaLabel={`Glasses: ${option.name}`}
                      name={option.name}
                      preview={<BartenderAvatar look={preview({ glasses: option.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, glasses: option.id })}
                    />
                  );
                })}
              </div>
            </Row>
          </>
        ) : null}

        {group === "hair" ? (
          <>
            <Row id="hair" title="Hair" value={labelFor(hairOptions, activeHair)}>
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Hair">
                {hairOptions.map((style) => {
                  const active = style.id === activeHair;
                  return (
                    <OptionCard
                      key={style.id}
                      active={active}
                      ariaLabel={`Hair: ${style.name}`}
                      name={style.name}
                      plain
                      preview={<BartenderAvatar look={preview({ hair: style.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, hair: style.id })}
                    />
                  );
                })}
              </div>
            </Row>

            <Row id="hair-color" title="Hair color">
              <GradientSlider
                label="Hair color"
                tone={look.hairTone}
                stops={HAIR_GRADIENT}
                onChange={(hairTone) => onChange({ ...look, hairTone })}
              />
            </Row>

            <Row
              id="facial-hair"
              title="Facial hair"
              value={labelFor(BARTENDER_FACIAL_HAIR, look.facialHair)}
            >
              <div
                className="bartender-options bartender-visual-options"
                role="group"
                aria-label="Facial hair"
              >
                {BARTENDER_FACIAL_HAIR.map((option) => {
                  const active = option.id === look.facialHair;
                  return (
                    <OptionCard
                      key={option.id}
                      active={active}
                      ariaLabel={`Facial hair: ${option.name}`}
                      name={option.name}
                      preview={<BartenderAvatar look={preview({ facialHair: option.id })} size={100} variant="bust" />}
                      onClick={() => onChange({ ...look, facialHair: option.id })}
                    />
                  );
                })}
              </div>
            </Row>
          </>
        ) : null}

        {group === "outfit" ? (
          <>
            <Row id="clothing" title="Clothing" value={activeOutfit.name}>
              <div
                className="bartender-options bartender-visual-options"
                role="group"
                aria-label="Clothing"
              >
                {BARTENDER_OUTFITS.map((outfit) => {
                  const owned =
                    outfit.price === 0 || ownsShopItem(bought, shopItemId("outfit", outfit.id));
                  const active = outfit.id === look.outfit;
                  return (
                    <OptionCard
                      key={outfit.id}
                      active={active}
                      locked={!owned}
                      ariaLabel={
                        owned
                          ? `Clothing: ${outfit.name}`
                          : `Clothing: ${outfit.name}, ${outfit.price} points in the shop`
                      }
                      badge={owned ? undefined : `${outfit.price} pts`}
                      name={outfit.name}
                      title={
                        owned ? outfit.name : `${outfit.name} · ${outfit.price} points in the shop`
                      }
                      preview={<BartenderAvatar look={preview({ outfit: outfit.id })} size={100} variant="outfit" />}
                      onClick={() => {
                        if (owned) onChange({ ...look, outfit: outfit.id });
                        else onOpenWardrobeShop();
                      }}
                    />
                  );
                })}
              </div>
              <p className="bartender-flair-note">
                Standard Tuxedo and Vest Uniform are free starter outfits.
                <button type="button" className="profile-shop-link" onClick={onOpenWardrobeShop}>
                  Open wardrobe shop
                </button>
              </p>
            </Row>

            <Row id="flair" title="Flair" value={activeFlair.name}>
              <div className="bartender-options bartender-visual-options" role="group" aria-label="Flair">
                {BARTENDER_FLAIR.map((flair) => {
                  const owned =
                    flair.price === 0 || ownsShopItem(bought, shopItemId("flair", flair.id));
                  const active = look.flair === flair.id;
                  return (
                    <OptionCard
                      key={flair.id}
                      active={active}
                      locked={!owned}
                      ariaLabel={
                        owned
                          ? `Flair: ${flair.name}`
                          : `Flair: ${flair.name}, ${flair.price} points in the shop`
                      }
                      badge={owned ? undefined : `${flair.price} pts`}
                      name={flair.name}
                      title={
                        owned ? flair.name : `${flair.name} · ${flair.price} points in the shop`
                      }
                      preview={<BartenderAvatar look={preview({ flair: flair.id })} size={100} variant="flair" />}
                      onClick={() => {
                        if (owned) onChange({ ...look, flair: flair.id });
                        else onOpenFlairShop();
                      }}
                    />
                  );
                })}
              </div>
              <p className="bartender-flair-note">
                Flair shows on your bartender and adds a glow to your profile.
                <button type="button" className="profile-shop-link" onClick={onOpenFlairShop}>
                  Open flair shop
                </button>
              </p>
            </Row>
          </>
        ) : null}
      </div>
    </section>
  );
}
