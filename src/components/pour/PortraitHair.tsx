import { useId } from "react";
import {
  hairColorFor,
  type HairStyleId,
  type BartenderLook,
  originalHairTone,
} from "@/lib/bartender";
import { cards } from "./portraitCards";

// Hairline and shoulder seams in the reference card's 310-unit square.
// The opening always belongs to the live face, eyes, ears, costume and neck.
type Cut = {
  card: number;
  x: number;
  y: number;
  top: number;
  w: number;
  seam: string;
  light: number;
  nape?: string;
};
const cuts: Partial<Record<HairStyleId, Cut>> = {
  "long-waves": {
    card: 1,
    x: 161,
    y: 89,
    top: 41,
    w: 0.484,
    light: 63,
    seam: "M15 295H111Q125 276 106 255Q97 241 108 227L135 218L138 205Q119 196 105 175Q88 170 96 147Q109 143 114 133Q125 117 130 102Q139 83 164 87Q190 83 202 117L216 142L228 150Q232 169 211 178Q198 198 182 206L184 219L214 241Q205 252 218 268L207 295H298",
    nape: "M28 49Q60 33 92 49L96 106L60 93L24 106Z",
  },
  "sleek-straight": {
    card: 2,
    x: 159,
    y: 89,
    top: 41,
    w: 0.489,
    light: 44,
    seam: "M15 292H63L84 229L88 257L96 295H109Q102 251 107 235L136 219L141 206Q109 189 105 165Q104 142 118 113Q131 81 160 86Q199 81 211 146L215 177L208 177Q202 196 179 208L179 218L210 234L206 295H222L232 248L248 293H296",
    nape: "M29 44H91L91 111L60 94L30 111Z",
  },
  "high-ponytail": {
    card: 3,
    x: 155,
    y: 92,
    top: 20,
    w: 0.49,
    light: 79,
    seam: "M15 169L74 171L78 142L97 135L100 134Q117 96 139 92L155 91Q193 80 206 136L210 142L220 137Q232 155 221 172L210 174Q202 193 186 203L183 216L202 228L215 237L270 246L296 240",
  },
  "blonde-waves": {
    card: 4,
    x: 154,
    y: 89,
    top: 42,
    w: 0.48,
    light: 179,
    seam: "M20 218L108 214L101 175L91 166L91 149L103 141Q113 125 121 105Q130 84 155 88Q182 82 193 116L213 152L207 177L195 180L177 201L175 218L193 231Q223 255 196 278L199 291H299",
  },
  "braided-crown": {
    card: 5,
    x: 160,
    y: 90,
    top: 37,
    w: 0.49,
    light: 76,
    seam: "M14 160L77 167L88 137L104 135L109 136Q121 82 161 88Q201 83 212 137L221 136L235 143L245 164L290 164",
  },
  "double-braids": {
    card: 6,
    x: 159,
    y: 88,
    top: 36,
    w: 0.5,
    light: 186,
    seam: "M23 231L82 227L89 232L87 270L88 296H114Q112 279 109 261L117 225L125 198L110 176L106 144Q125 84 159 86Q195 79 213 139Q218 164 193 195L207 225L213 260L203 296H231L226 228L237 227H292",
  },
  "side-braid": {
    card: 7,
    x: 155,
    y: 92,
    top: 34,
    w: 0.498,
    light: 76,
    seam: "M12 155L86 143L96 138L103 140Q112 93 153 90Q193 85 207 137L211 140L222 150L226 169L213 176Q195 193 177 205L179 212L198 227L206 250L194 296L222 296L219 265L226 224L235 232H295",
  },
  "voluminous-curls": {
    card: 8,
    x: 155,
    y: 91,
    top: 36,
    w: 0.49,
    light: 66,
    seam: "M16 226L61 240L105 221L135 211L137 206Q105 189 101 164L103 141L113 135L114 122L130 116L133 94L154 89L178 92L187 104L198 107L202 123L208 141L212 157Q208 189 180 205L183 215L230 238L288 238",
    nape: "M32 46H88L84 94L60 88L36 94Z",
  },
  "dark-curls": {
    card: 9,
    x: 158,
    y: 91,
    top: 36,
    w: 0.48,
    light: 38,
    seam: "M22 237L74 250L125 219L137 215L137 207Q115 191 100 163L106 142L116 134L117 116L130 105L136 91L159 89L183 92L194 112L207 127L207 143L217 156Q202 194 184 205L183 218L243 249L292 228",
    nape: "M32 46H88L84 94L60 88L36 94Z",
  },
  "natural-afro": {
    card: 10,
    x: 158,
    y: 99,
    top: 24,
    w: 0.48,
    light: 53,
    seam: "M18 223L122 229L136 220L136 208Q113 191 99 172L94 157L110 130L119 112Q132 112 133 101Q144 104 147 96Q161 104 170 96Q176 103 184 100Q187 108 195 107L209 129L222 161L216 174Q204 190 181 206L180 220L207 228L294 225",
    nape: "M32 49H88V97L60 92L32 97Z",
  },
  "space-buns": {
    card: 11,
    x: 156,
    y: 94,
    top: 35,
    w: 0.5,
    light: 88,
    seam: "M12 221L114 221L112 188L103 163L109 142Q125 88 156 92Q193 86 208 148L206 174L194 193L192 220L297 222",
  },
  "half-up-waves": {
    card: 12,
    x: 155,
    y: 91,
    top: 14,
    w: 0.486,
    light: 92,
    seam: "M15 295H97Q87 276 108 249L111 236L102 221L132 208Q115 198 106 177L92 170L89 150Q107 142 111 132Q130 81 155 89Q184 82 199 128L222 150L216 177L204 177Q193 198 177 207L181 222L206 241Q192 256 210 275L203 296L298 296",
    nape: "M28 48H92L96 106L60 93L24 106Z",
  },
  "top-knot": {
    card: 13,
    x: 158,
    y: 92,
    top: 16,
    w: 0.493,
    light: 47,
    seam: "M14 136L100 136L108 136Q124 85 160 90Q196 89 210 136L235 138H294",
  },
  "shaggy-layers": {
    card: 14,
    x: 159,
    y: 91,
    top: 34,
    w: 0.487,
    light: 78,
    seam: "M20 233L99 227L136 218L139 207Q117 194 105 175Q92 173 87 148L109 136L112 130Q141 122 146 90L169 89Q183 120 210 128L227 151Q222 172 211 175Q201 195 178 207L179 221L244 232L294 235",
    nape: "M32 46H88L84 92L60 88L36 92Z",
  },
  "blonde-bob": {
    card: 15,
    x: 156,
    y: 92,
    top: 34,
    w: 0.488,
    light: 193,
    seam: "M18 224L118 222L131 209L110 182L99 171L90 155Q113 141 124 111Q131 86 178 90Q201 89 208 139L215 138Q226 145 222 157Q218 172 206 175Q198 193 177 206L175 218L296 221",
  },
  "side-sweep": {
    card: 16,
    x: 154,
    y: 105,
    top: 31,
    w: 0.492,
    light: 55,
    seam: "M21 134L85 141L96 137L103 158L107 131Q109 115 118 113L151 103L149 111Q175 108 188 93L202 122L206 155L210 139L232 141H296",
  },
};

export function hasPortraitHair(hair: HairStyleId) {
  return !!cuts[hair];
}

export function PortraitHair({ look, back }: { look: BartenderLook; back: boolean }) {
  const uid = "locks" + useId().replace(/\W/g, "");
  const cut = cuts[look.hair]!;
  const { url, contour } = cards[cut.card - 1]!;
  const color = hairColorFor(look);
  const native = look.hairTone === originalHairTone(look.hair);
  const tones = [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255);
  if (back)
    return (
      <g data-hair-layer="back">
        {cut.card === 16 && (
          <path
            d="M34 58Q30 56 29 50L30 39Q57 13 90 39L90 55L86 58L79 39H42Z"
            fill={native ? "#390c1c" : color}
            stroke="#12090b"
          />
        )}
        {cut.nape && (
          <path d={cut.nape} fill={native ? "#211413" : color} stroke="#170e0e" strokeWidth="1.4" />
        )}
      </g>
    );
  const width =
    {
      round: 3,
      peach: 2,
      heart: 2.5,
      square: 1,
      sculpt: 1,
      long: -1,
      diamond: -0.5,
      soft: 1,
      taper: 0.5,
      oval: 0,
    }[look.face] +
    ((look.width ?? 50) - 50) * 0.039;
  const scaleX = Math.min(cut.w * (1 + width * 0.019), 0.513);
  const top = Math.min(0.49, 30 / (cut.y - cut.top));
  const y = look.hair === "side-sweep" ? 38 : 33;
  const seam = cut.seam + "V7H14Z";

  const id = "#" + uid;

  const reachesHem = [1, 2, 6, 7, 12].includes(cut.card);
  const draw = (sy: number, anchor = y, sourceY = cut.y) => (
    <use
      href={"#" + uid + "hair"}
      transform={`translate(60 ${anchor}) scale(${scaleX} ${sy}) translate(${-cut.x} ${-sourceY})`}
    />
  );
  const shoulderY = cut.y + (95 - y) / 0.49;
  const ratio = 255 / cut.light;
  return (
    <g data-hair-layer="front" data-hair-card={cut.card}>
      <defs>
        <g id={uid + "hair"} clipPath={"url(" + id + "outline)"}>
          <g clipPath={"url(" + id + "seam)"}>
            <image
              href={url}
              width="310"
              height="310"
              preserveAspectRatio="none"
              filter={native ? undefined : "url(" + id + "tint)"}
            />
          </g>
        </g>
        <clipPath id={uid + "outline"}>
          <path d={contour} clipRule="evenodd" />
        </clipPath>
        <clipPath id={uid + "seam"}>
          <path d={seam} />
        </clipPath>
        <clipPath id={uid + "top"}>
          <rect x="0" y="0" width="120" height={y + 0.95} />
        </clipPath>
        <clipPath id={uid + "bottom"}>
          <rect x="0" y={y} width="120" height={reachesHem ? 96 - y : 156} />
        </clipPath>
        <clipPath id={uid + "hem"}>
          <rect x="0" y="95" width="120" height="62" />
        </clipPath>
        {!native && (
          <filter id={uid + "tint"} colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              {(["feFuncR", "feFuncG", "feFuncB"] as const).map((Channel, i) => {
                const tone = tones[i]!;
                const ramp = Array.from({ length: 65 }, (_, k) => {
                  const t = (k / 64) * ratio;
                  return Math.min(
                    1,
                    t <= 1
                      ? 0.024 + Math.max(0, (t - 0.16) / 0.84) * (tone - 0.024)
                      : tone + (1 - tone) * (t - 1) * 0.4,
                  );
                });
                return <Channel key={i} type="table" tableValues={ramp.join(" ")} />;
              })}
            </feComponentTransfer>
          </filter>
        )}
      </defs>
      {[3, 5, 7, 13].includes(cut.card) &&
        [false, true].map((right) =>
          right && cut.card === 3 ? null : (
            <g key={String(right)} transform={right ? "translate(120 0) scale(-1 1)" : undefined}>
              <path
                d={
                  cut.card === 13
                    ? "M33 44C35 62 21 63 28 76Q29 79 34 81Q24 75 32 65Q37 59 35 45Z"
                    : "M34 41C25 52 37 59 29 70C23 78 36 83 29 90Q37 88 31 79Q26 73 34 66C39 60 29 56 36 44Z"
                }
                fill={native ? (cut.card === 5 ? "#743221" : "#3e2119") : color}
                stroke="#190c09"
                strokeWidth=".85"
                strokeLinejoin="round"
              />
            </g>
          ),
        )}
      {top === 0.49 && !reachesHem ? (
        draw(0.49)
      ) : (
        <>
          <g clipPath={"url(" + id + "top)"}>{draw(top)}</g>
          <g clipPath={"url(" + id + "bottom)"}>{draw(0.49)}</g>
          {reachesHem && (
            <g clipPath={"url(" + id + "hem)"}>{draw(62 / (293 - shoulderY), 95, shoulderY)}</g>
          )}
        </>
      )}
    </g>
  );
}
