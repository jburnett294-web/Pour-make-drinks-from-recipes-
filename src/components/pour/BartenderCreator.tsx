import {
  useId,
  useRef,
  useEffect,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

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
  originalHairTone,
  hairStylesFor,
  flairById,
  gradientColor,
  gradientCss,
  outfitById,
  sameBartenderLook,
  type BartenderLook,
} from "@/lib/bartender";
import { ownsShopItem, shopItemId } from "@/lib/shop";

import {
  Search,
  Mars,
  Venus,
  ScanFace,
  Eye,
  Scissors,
  Shirt,
  Shuffle,
  Maximize2,
  X,
  Check,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { STUDIO_DEFAULTS, type StudioDetails } from "@/lib/bartender";
const GROUPS = [
  { id: "face", label: "Face", Icon: ScanFace },
  { id: "eyes", label: "Eyes", Icon: Eye },
  { id: "hair", label: "Hair", Icon: Scissors },
  { id: "outfit", label: "Outfit", Icon: Shirt },
] as const;

type GroupId = (typeof GROUPS)[number]["id"];

function Row({
  id,
  title,
  action,
  value,
  children,
}: {
  id: string;
  title: ReactNode;
  action?: ReactNode;
  value?: string | undefined;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const list = body.current?.querySelector<HTMLElement>(
      ".bartender-visual-options,.ps-features,.ps-swatches",
    );
    if (!list || typeof ResizeObserver === "undefined") return;
    const check = () => setOverflow(list.scrollWidth > list.clientWidth + 2);
    const observer = new ResizeObserver(check);
    observer.observe(list);
    check();
    return () => observer.disconnect();
  }, [id]);
  useEffect(() => {
    const active = body.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const list = active?.parentElement;
    if (!list || !active) return;
    const rect = active.getBoundingClientRect(),
      frame = list.getBoundingClientRect();
    if (rect.left < frame.left || rect.right > frame.right)
      list.scrollLeft += rect.left - frame.left - (frame.width - rect.width) / 2;
  }, [value, id]);
  function scroll(dir: number) {
    const list = body.current?.querySelector<HTMLElement>(
      ".bartender-visual-options,.ps-features,.ps-swatches",
    );
    if (list) list.scrollBy({ left: dir * list.clientWidth * 0.8, behavior: "smooth" });
  }
  return (
    <section data-row={id} className="bartender-row" aria-labelledby={`bartender-${id}-title`}>
      <div className="bartender-row-head">
        <h3 id={`bartender-${id}-title`}>{title}</h3>
        {action}
        {value ? <span>{value}</span> : null}
        {overflow && (
          <div className="ps-scroll">
            <button
              type="button"
              aria-label={"Scroll " + title + " left"}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label={"Scroll " + title + " right"}
              onClick={() => scroll(1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
      <div ref={body} className="bartender-row-body">
        {children}
      </div>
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
  const [group, setGroup] = useState<GroupId>("face");
  const idBase = useId();
  const zoom = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const activeFlair = flairById(look.flair);
  const activeOutfit = outfitById(look.outfit);
  const dirty = !sameBartenderLook(look, savedLook);
  const saveStatus = dirty
    ? "Unsaved changes"
    : justSaved
      ? "Saved! Your new bartender is ready."
      : "Saved.";

  const hairOptions = hairStylesFor(look.presentation);
  const [hairQuery, setHairQuery] = useState("");
  useEffect(() => setHairQuery(""), [group, look.presentation]);
  const matchingStyles = hairOptions.filter(({ name }) =>
    name.toLowerCase().includes(hairQuery.trim().toLowerCase()),
  );

  // The red sweep uses painted color. Its slider position is copper on the
  // vector cuts, so start those in chestnut until a custom color is chosen.
  const cutTone =
    look.hair === "side-sweep" && look.hairTone === originalHairTone(look.hair)
      ? 11
      : look.hairTone;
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

  const [hair, setHair] = useState(true),
    [clothes, setClothes] = useState(true),
    [extras, setExtras] = useState(true);

  const detail = (key: keyof StudioDetails, label: string) => (
    <label className="ps-range">
      {label}
      <input
        type="range"
        min="0"
        max="100"
        value={look[key] ?? STUDIO_DEFAULTS[key]}
        onChange={(e) => onChange({ ...look, [key]: +e.target.value })}
      />
      <span>{look[key] ?? STUDIO_DEFAULTS[key]}%</span>
    </label>
  );
  function features(key: "brow" | "nose" | "lips", names: string[]) {
    return (
      <div className="ps-features">
        {names.map((name, i) => (
          <button
            key={name}
            aria-pressed={(look[key] ?? 0) === i}
            onClick={() => onChange({ ...look, [key]: i })}
          >
            <BartenderAvatar
              size={104}
              variant="bust"
              hideAccessories
              hideHair
              look={preview({ [key]: i })}
            />
            {name}
          </button>
        ))}
      </div>
    );
  }
  function randomize() {
    setHairQuery("");
    setHair(true);
    const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
    onChange({
      ...look,
      hair: pick(hairOptions).id,
      face: pick(BARTENDER_FACES).id,
      eyes: pick(BARTENDER_EYE_STYLES).id,
      expression: pick(BARTENDER_EXPRESSIONS).id,
      skinTone: Math.round(Math.random() * 100),
      hairTone: Math.round(Math.random() * 100),
      eyeTone: Math.round(Math.random() * 100),
      nose: Math.floor(Math.random() * 5),
      brow: Math.floor(Math.random() * 5),
    });
  }
  const portrait = (
    <BartenderAvatar
      variant="portrait"
      size={360}
      look={look}
      hideHair={!hair}
      hideAccessories={!extras}
      hideOutfit={!clothes}
    />
  );
  return (
    <section className="bartender-studio ps" aria-label="Bartender creator">
      <header>
        <h2>Character Studio</h2>
        <button
          aria-label="Reset bartender to default"
          onClick={() => {
            setHairQuery("");
            onChange({ ...DEFAULT_BARTENDER_LOOK });
            setHair(true);
            setClothes(true);
            setExtras(true);
          }}
        >
          <RotateCcw size={16} />
          Reset
        </button>
        <button className="ps-save" aria-label="Save bartender" disabled={!dirty} onClick={onSave}>
          <Check size={17} />
          {dirty ? "Save Character" : "Saved"}
        </button>
      </header>
      <aside>
        <div className="ps-stage">
          {portrait}
          <button
            type="button"
            className="ps-expand"
            aria-label="Expand portrait"
            aria-haspopup="dialog"
            onClick={() => {
              setExpanded(true);
              zoom.current?.showModal();
            }}
          >
            <Maximize2 size={15} />
          </button>
        </div>
        <dialog
          className="ps-zoom"
          ref={zoom}
          aria-label="Bartender portrait"
          onClose={() => setExpanded(false)}
          onClick={() => zoom.current?.close()}
        >
          {expanded && portrait}
          <button type="button" aria-label="Close portrait">
            <X size={20} />
          </button>
        </dialog>
        <div className="ps-info">
          <h3>Your bartender</h3>
          <div className="ps-gender">
            {BARTENDER_PRESENTATIONS.map((opt) => (
              <button
                key={opt.id}
                aria-label={"Bartender: " + opt.name}
                aria-pressed={look.presentation === opt.id}
                onClick={() => {
                  if (look.presentation !== opt.id)
                    onChange({
                      ...look,
                      presentation: opt.id,
                      hair: defaultHairFor(opt.id),
                      hairTone: originalHairTone(defaultHairFor(opt.id)) ?? look.hairTone,
                      outfit:
                        look.outfit === "vest" || look.outfit === "tuxedo"
                          ? opt.defaultOutfit
                          : look.outfit,
                    });
                }}
              >
                {opt.name}
              </button>
            ))}
          </div>
          <button className="ps-random" onClick={randomize}>
            <Shuffle size={15} />
            Randomize
          </button>
          <p role="status">{saveStatus}</p>
        </div>
      </aside>
      <div className="ps-editor">
        <div className="bartender-tabs" role="tablist" aria-label="Customization category">
          {GROUPS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={idBase + "-tab-" + id}
              aria-controls={idBase + "-panel"}
              aria-selected={id === group}
              tabIndex={id === group ? 0 : -1}
              onKeyDown={(e) => handleTabKey(e, id)}
              onClick={() => setGroup(id)}
            >
              <Icon size={21} />
              {label}
            </button>
          ))}
        </div>
        <div
          id={idBase + "-panel"}
          key={group}
          role="tabpanel"
          aria-labelledby={idBase + "-tab-" + group}
          className="bartender-category-panel"
          data-group={group}
        >
          {group === "face" && (
            <>
              <Row id="face" title="Face shape" value={labelFor(BARTENDER_FACES, look.face)}>
                <div
                  className="bartender-options bartender-visual-options"
                  role="group"
                  aria-label="Face"
                >
                  {BARTENDER_FACES.map((option) => {
                    const active = option.id === look.face;
                    return (
                      <OptionCard
                        key={option.id}
                        active={active}
                        ariaLabel={`Face: ${option.name}`}
                        name={option.name}
                        preview={
                          <BartenderAvatar
                            hideHair
                            hideAccessories
                            look={preview({ face: option.id })}
                            size={100}
                            variant="bust"
                          />
                        }
                        onClick={() => onChange({ ...look, face: option.id })}
                      />
                    );
                  })}
                </div>
              </Row>
              <Row id="skin-color" title="Skin tone">
                <div className="ps-swatches">
                  {[0, 10, 22, 34, 42, 52, 62, 72, 82, 92, 100].map((n) => (
                    <button
                      key={n}
                      aria-label={"Skin tone " + n}
                      aria-pressed={look.skinTone === n}
                      style={{ background: gradientColor(SKIN_GRADIENT, n) }}
                      onClick={() => onChange({ ...look, skinTone: n })}
                    />
                  ))}
                </div>
                <GradientSlider
                  label="Skin color"
                  stops={SKIN_GRADIENT}
                  tone={look.skinTone}
                  onChange={(skinTone) => onChange({ ...look, skinTone })}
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
                        preview={
                          <BartenderAvatar
                            look={preview({ expression: option.id })}
                            size={100}
                            variant="bust"
                          />
                        }
                        onClick={() => onChange({ ...look, expression: option.id })}
                      />
                    );
                  })}
                </div>
              </Row>
              <details className="ps-more">
                <summary>Fine tuning · face, nose & lips</summary>
                <div className="ps-measure">
                  {detail("cheek", "Cheek size")}
                  {detail("jaw", "Jawline")}
                  {detail("width", "Face width")}
                  {detail("height", "Face height")}
                  {detail("blush", "Blush")}
                  <label>
                    Freckles
                    <input
                      type="checkbox"
                      checked={!!look.freckles}
                      onChange={(e) => onChange({ ...look, freckles: +e.target.checked })}
                    />
                  </label>
                </div>
                <Row id="nose" title="Nose shape">
                  {features("nose", ["Button", "Small", "Soft", "Upturned", "Defined"])}
                </Row>
                <Row id="lips" title="Smile lip color">
                  <div className="ps-swatches">
                    {["#bb5945", "#983645", "#d87c71", "#854438", "#9e5065"].map((color, i) => (
                      <button
                        key={color}
                        aria-label={"Lip color " + (i + 1)}
                        style={{ background: color }}
                        aria-pressed={(look.lips ?? 0) === i}
                        onClick={() => onChange({ ...look, lips: i, expression: "smile" })}
                      />
                    ))}
                  </div>
                </Row>
              </details>
            </>
          )}
          {group === "eyes" && (
            <>
              <Row id="eyes" title="Eyes" value={labelFor(BARTENDER_EYE_STYLES, look.eyes)}>
                <div
                  className="bartender-options bartender-visual-options"
                  role="group"
                  aria-label="Eyes"
                >
                  {BARTENDER_EYE_STYLES.map((style) => {
                    const active = style.id === look.eyes;
                    return (
                      <OptionCard
                        key={style.id}
                        active={active}
                        ariaLabel={`Eyes: ${style.name}`}
                        name={style.name}
                        preview={
                          <BartenderAvatar
                            hideAccessories
                            look={preview({ eyes: style.id })}
                            size={100}
                            variant="bust"
                          />
                        }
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
              <div className="ps-measure">
                {detail("eyeSize", "Eye size")}
                {detail("eyeGap", "Eye spacing")}
              </div>
              <Row id="brows" title="Eyebrow shape">
                {features("brow", ["Soft", "Straight", "Bold", "High", "Angled"])}
              </Row>
              <Row id="glasses" title="Glasses" value={labelFor(BARTENDER_GLASSES, look.glasses)}>
                <div
                  className="bartender-options bartender-visual-options"
                  role="group"
                  aria-label="Glasses"
                >
                  {BARTENDER_GLASSES.map((option) => {
                    const active = option.id === look.glasses;
                    return (
                      <OptionCard
                        key={option.id}
                        active={active}
                        ariaLabel={`Glasses: ${option.name}`}
                        name={option.name}
                        preview={
                          <BartenderAvatar
                            uniform
                            look={preview({ glasses: option.id })}
                            size={100}
                            variant="bust"
                          />
                        }
                        onClick={() => {
                          setExtras(true);
                          onChange({ ...look, glasses: option.id });
                        }}
                      />
                    );
                  })}
                </div>
              </Row>
            </>
          )}
          {group === "hair" && (
            <>
              <Row
                id="hair"
                title={
                  look.presentation === "male" ? (
                    <>
                      <Mars aria-hidden="true" size={20} color="#43bcff" />
                      Male hairstyles
                    </>
                  ) : (
                    <>
                      <Venus aria-hidden="true" size={20} color="#ff7ead" />
                      Female hairstyles
                    </>
                  )
                }
                action={
                  <label className="ps-hair-search">
                    <Search size={16} aria-hidden="true" />
                    <input
                      type="search"
                      value={hairQuery}
                      onChange={(event) => setHairQuery(event.target.value)}
                      aria-label="Search hairstyles"
                      placeholder="Search hairstyles…"
                    />
                  </label>
                }
              >
                <div
                  className="bartender-options bartender-visual-options"
                  role="group"
                  aria-label="Hair"
                >
                  {!matchingStyles.length && (
                    <p role="status">No matching hairstyles. Try another name.</p>
                  )}
                  {matchingStyles.map((style) => {
                    const active = style.id === activeHair;
                    const hairTone = active
                      ? look.hairTone
                      : (originalHairTone(style.id) ?? cutTone);
                    return (
                      <OptionCard
                        key={style.id}
                        active={active}
                        ariaLabel={`Hair: ${style.name}`}
                        name={style.name}
                        plain
                        preview={
                          <BartenderAvatar
                            uniform
                            look={preview({ hair: style.id, hairTone })}
                            size={100}
                            variant="bust"
                          />
                        }
                        onClick={() => {
                          setHair(true);
                          onChange({ ...look, hair: style.id, hairTone });
                        }}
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
                        preview={
                          <BartenderAvatar
                            uniform
                            look={preview({ facialHair: option.id })}
                            size={100}
                            variant="bust"
                          />
                        }
                        onClick={() => onChange({ ...look, facialHair: option.id })}
                      />
                    );
                  })}
                </div>
              </Row>
            </>
          )}
          {group === "outfit" && (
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
                          owned
                            ? outfit.name
                            : `${outfit.name} · ${outfit.price} points in the shop`
                        }
                        preview={
                          <BartenderAvatar
                            look={preview({ outfit: outfit.id })}
                            size={100}
                            variant="outfit"
                          />
                        }
                        onClick={() => {
                          if (owned) {
                            setClothes(true);
                            onChange({ ...look, outfit: outfit.id });
                          } else onOpenWardrobeShop();
                        }}
                      />
                    );
                  })}
                </div>
                <p className="bartender-flair-note">
                  <button type="button" className="profile-shop-link" onClick={onOpenWardrobeShop}>
                    Open wardrobe shop
                  </button>
                </p>
              </Row>
              <Row id="flair" title="Flair" value={activeFlair.name}>
                <div
                  className="bartender-options bartender-visual-options"
                  role="group"
                  aria-label="Flair"
                >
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
                        preview={
                          <BartenderAvatar
                            uniform
                            look={preview({ flair: flair.id })}
                            size={100}
                            variant="flair"
                          />
                        }
                        onClick={() => {
                          if (owned) {
                            setExtras(true);
                            onChange({ ...look, flair: flair.id });
                          } else onOpenFlairShop();
                        }}
                      />
                    );
                  })}
                </div>
                <p className="bartender-flair-note">
                  <button type="button" className="profile-shop-link" onClick={onOpenFlairShop}>
                    Open flair shop
                  </button>
                </p>
              </Row>
            </>
          )}
        </div>
        <details className="ps-more ps-export">
          <summary>Preview options</summary>
          <div className="ps-toggles">
            <label>
              Show Hair
              <input type="checkbox" checked={hair} onChange={() => setHair(!hair)} />
            </label>
            <label>
              Show Outfit
              <input type="checkbox" checked={clothes} onChange={() => setClothes(!clothes)} />
            </label>
            <label>
              Show Accessories
              <input type="checkbox" checked={extras} onChange={() => setExtras(!extras)} />
            </label>
          </div>
        </details>
        <Row id="backdrop-color" title="Backdrop color">
          <GradientSlider
            label="Backdrop color"
            tone={look.backdropTone}
            stops={BACKDROP_GRADIENT}
            onChange={(backdropTone) => onChange({ ...look, backdropTone })}
          />
        </Row>
      </div>
    </section>
  );
}
