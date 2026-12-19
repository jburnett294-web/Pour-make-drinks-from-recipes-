import { cascadeInk } from "./cascadeInk";
import { hairPigments } from "./hairPigments";
import { hairLight } from "./hairLight";
import { useId } from "react";
import { type BartenderLook } from "@/lib/bartender";
import { faceGeometry } from "./faceGeometry";
import { mixHex } from "./bartenderHairCore";
import { frames } from "./salonFrames";
const ink = "#0a0505";

const linings = {
  cascade: "M60 17C20 16 24 68 17 88Q24 104 32 107L60 102L88 107Q96 104 103 88C96 68 100 16 60 17Z",
  crop: "M31 58Q24 21 60 21Q96 21 89 58Q60 42 31 58Z",
  pixie:
    "M26 55Q23 22 60 22Q97 22 94 55Q95 65 90 68L92 66Q90 72 80 72L74 73H46L40 72Q30 72 28 66L30 68Q25 65 26 55Z",
  tied: "M29 59Q27 22 60 22Q93 22 91 59Q60 48 29 59Z",
  updo: "M22 69Q14 22 60 22Q93 22 91 59L82 67L43 78Q37 81 22 69Z",
  drape: "M60 18C12 18 29 63 21 94L37 108L60 103L83 108L99 94C91 63 108 18 60 18Z",
  bob: "M60 20Q24 21 24 78Q31 90 52 89L60 85L68 89Q89 90 96 78Q96 21 60 20Z",
  braid: "M60 22Q20 23 25 70L40 89L71 75Q95 74 91 53Q89 19 60 22Z",
  pony: "M60 21Q24 20 29 58L40 61Q63 78 91 82L100 70Q102 38 85 28Z",
  flow: "M60 21C17 21 39 78 26 91L38 105L60 103L82 105L94 91C81 78 103 21 60 21Z",
};

// One interlocking plait, bent around the crown or hanging over the
// shoulder. Draw from the tip up, so each crossing hides the next root.
function Plait({
  id,
  crown,
  palette,
}: {
  id: string;
  crown: boolean;
  palette: ReturnType<typeof hairPigments>;
}) {
  const { base, shade, satin, tip } = palette;
  const count = crown ? 26 : 10;
  return (
    <g>
      <defs>
        <linearGradient id={id + "weave"} x1=".15" x2=".86" y1=".25" y2=".77">
          <stop stopColor={shade} />
          <stop offset=".36" stopColor={base} />
          <stop offset=".58" stopColor={satin} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <g id={id + "link"}>
          <path
            d="M-8.9 -8 C-13 -1 -10.2 4.5 -4.5 7 Q2.2 10 3 14 C8.3 2.3 -6 -1 -8.9 -8Z"
            fill={`url(#${id}weave)`}
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            d="M-9.1 -6Q-9 -1 -3 2 Q2 5 3 10 Q3 5 -3 1 Q-6 -1 -9.1 -6 M-10 -2 Q-10 4 -3 6 Q-9 4 -10 -2"
            fill={shade}
          />
          <path
            d="M-9 -1 Q-8 3 -2 5 L-4 3.1 L-.8 4.5 Q-4 1 -6 .7 L-5 2.4Z"
            fill={tip}
            opacity=".55"
          />
        </g>
      </defs>
      {Array.from({ length: count }, (_, n) => {
        const i = count - n - 1;
        const angle = (i - (count - 1) / 2) * 7.35;
        const place = crown
          ? `translate(0 12) rotate(${angle}) translate(0 -43) rotate(-90) scale(.77 .87)`
          : `translate(${-27.8 + Math.sin(i * 0.56) * 1.8} ${62 + 5.9 * i}) scale(${1 - i * 0.021} .98)`;
        return (
          <use key={i} href={"#" + id + "link"} transform={place + (i % 2 ? " scale(-1 1)" : "")} />
        );
      })}
    </g>
  );
}

const strands: Partial<Record<BartenderLook["hair"], string>> = {
  "high-bun": "M36 45C36 58 36 63 30 72Q23 82 35 90Q27 81 33 74Q41 65 36 45Z",
  "messy-bun": "M36 42C27 56 42 64 32 74 Q25 82 34 89Q29 81 36 76 C46 66 32 56 36 42Z",
  "double-buns": "M36 46 C39 56 29 62 34 70C45 83 29 85 34 94C26 85 40 83 31 73Q25 67 36 46Z",
  "braided-crown": "M37 46 C40 57 27 65 32 73Q42 85 34 94 Q37 86 30 79C21 70 36 60 37 46Z",
  "high-ponytail": "M37.5 44 C41 67 28 74 36 91Q26 85 31.7 69Q37 57 34 51Z",
  "elegant-updo": "M33 47 C38 56 26 68 35 78Q39 84 34 93Q36 86 30 80C21 67 34 61 30 50Z",
  "side-braid": "M34 53C34 64 28 77 34 82C20 74 35 56 32 51Z",
};

// Side hair that tucks behind the ear: it sits in the back layer, under the face,
// so the ear is drawn in front of it.
const tucked: Partial<Record<BartenderLook["hair"], string>> = {
  "man-bun": "M32 42Q23 65 31 75Q29 65 32 62Z",
};

// Hand-inked on the 314-unit reference sheet. Each lock has its own
// contour and broken highlights. Paint from the outer mass to the part.
const ringlets = [
  [
    "M139 45C116 42 111 63 104 67C93 73 85 65 86 88C87 99 57 88 70 119C73 129 44 128 59 148C68 158 34 164 54 179C71 191 38 191 56 209C69 222 69 203 70 193C89 189 65 168 76 163C97 152 73 143 84 134C109 123 86 108 104 97C126 83 104 77 122 69Z",
    "M110 60Q117 44 132 48Q119 49 110 60M103 68C89 69 83 75 89 89Q88 74 103 68M78 97Q63 102 70 116Q68 105 78 97M66 128Q52 133 59 144L58 139Q59 134 66 128M53 160Q43 167 54 176Q48 168 53 160M52 192Q44 198 51 202Z",
  ],
  [
    "M164 53Q148 38 130 48C113 56 124 66 103 77C95 83 111 96 87 100C67 105 92 123 73 133C55 142 79 152 63 158C39 169 74 178 58 192C45 211 82 203 61 216C52 225 82 221 69 236Q63 242 76 244C68 237 96 240 81 222C72 207 94 209 78 196C65 186 96 176 79 163C66 151 96 151 92 136C89 119 115 129 114 107C114 88 137 96 136 75Z",
    "M148 46Q125 44 121 61L127 54L125 59Q132 47 148 46 M110 73Q97 76 103 87Q102 79 110 73 M90 101Q72 103 82 121L81 111L83 115Q80 106 90 101 M71 136Q59 142 69 153Q64 143 71 136M64 160Q52 166 65 176L61 168L64 171Q60 165 64 160 M59 194Q53 200 66 204Q58 199 59 194 M63 215Q54 222 72 222Q61 219 63 215",
  ],
  [
    "M165 46C158 34 135 37 130 48C107 53 122 73 107 82C91 91 110 97 94 109C84 117 101 123 82 132C59 144 93 148 73 161C55 173 87 176 74 191C60 207 90 207 79 224Q74 235 84 237Q83 230 90 228C112 211 80 208 97 197C114 184 84 180 99 169C113 156 92 149 107 136C117 127 107 108 128 102C148 96 131 73 164 70Z",
    "M161 44Q148 34 132 48Q147 39 161 44 M132 50Q114 51 116 71L119 64L119 68Q119 55 132 50 M110 82Q98 85 102 100Q102 89 110 82 M95 110Q88 116 95 125Z M86 132C63 141 83 148 79 154Q80 150 78 143L80 145Q77 138 86 132 M76 161Q61 168 78 179L74 173L77 175Q69 167 76 161M75 192Q65 200 82 209Q71 199 75 192",
  ],
  [
    "M164 63Q146 41 125 61C116 71 127 79 109 87C95 93 112 105 99 113C88 120 110 129 89 139C72 147 99 154 84 165C68 176 98 178 87 190C69 208 102 209 86 226C78 239 101 235 92 248Q102 247 104 237C105 230 94 225 104 216C115 207 90 201 106 190C119 180 94 174 105 162C118 152 95 146 112 135C123 125 106 112 131 107Q149 104 142 86Q144 73 164 79Z",
    "M158 60Q138 43 123 68Q137 51 158 60M122 78Q114 89 108 89Q98 96 106 105Q103 94 112 91Q122 87 122 78M102 114Q95 118 103 128Q99 121 102 114M94 139Q76 146 90 157Q83 148 94 139 M86 165Q74 171 89 181L85 175L87 177Q82 171 86 165 M89 191Q78 198 93 207Q85 196 89 191M89 224Q79 231 95 233Q86 229 89 224",
  ],
  [
    "M164 72C152 52 125 64 127 84C127 94 98 85 109 114C115 130 83 131 99 149C112 164 78 167 98 181C115 194 82 196 104 211C114 220 86 226 105 234C98 221 130 226 112 210C99 198 127 197 113 182C100 169 124 169 110 155C99 144 127 146 119 126C111 105 137 119 139 99Q141 83 164 93Z",
    "M160 70Q140 54 129 78L135 72L133 76Q144 61 160 70 M124 92Q102 92 111 112Q110 100 124 92 M109 129Q90 138 103 151L100 142L103 146Q98 139 109 129 M101 166Q85 173 104 184Q93 174 101 166 M102 196Q92 201 106 210Q99 203 102 196 M108 218Q94 225 103 231Z",
  ],
  [
    "M164 88Q155 68 139 86Q134 93 132 97C125 102 113 99 119 118Q118 111 132 111Q140 110 140 102Q143 88 163 92Z",
    "M159 84Q147 74 139 91Q148 80 159 84",
  ],

  [
    "M184 47Q213 40 218 64C230 70 240 67 237 87C236 94 261 91 252 114Q248 123 262 127Q274 132 261 151C290 162 253 172 271 189C281 208 252 206 264 224Q267 235 251 234C263 221 235 215 249 199C261 184 228 173 245 158C260 145 223 140 234 120C241 102 208 106 208 86Z",
    "M199 49Q214 49 217 65Q209 52 199 49M219 68Q239 69 234 88Q234 74 219 68 M241 95Q257 98 249 117Q251 102 241 95M258 126Q272 134 261 145Q267 135 258 126M261 152Q280 156 269 171Q272 158 261 152M267 188Q276 196 262 204Z",
  ],
  [
    "M164 47C178 29 194 46 201 58C224 58 208 80 232 86C251 92 228 107 242 117C267 131 239 133 256 148C274 161 242 165 261 180C276 191 246 197 264 208C283 223 249 221 259 237Q252 244 246 238C261 230 228 228 241 209C251 196 222 183 243 172C257 161 223 149 234 132C241 123 217 116 220 101C222 82 190 94 190 74Z",
    "M168 46Q183 32 196 54Q182 39 168 46M201 60Q214 59 215 75Q210 65 201 60M225 85C247 91 231 101 241 113Q238 103 240 97Q241 87 225 85 M245 121Q256 129 250 139Q250 128 245 121M255 148Q266 157 254 165L257 158L255 159Q258 155 255 148 M262 183Q271 188 258 199Z M261 208Q268 215 258 221Z",
  ],
  [
    "M164 56Q189 33 200 64Q220 64 219 83C218 100 244 89 232 116C227 128 259 125 247 147C238 161 270 164 252 180C238 191 269 193 251 210C237 221 264 226 244 236Q248 230 240 227C218 219 247 207 229 196C210 183 241 180 225 166C213 153 236 145 219 130C210 122 226 106 198 100Z",
    "M169 54Q189 38 197 63Q184 45 169 54 M201 66Q220 67 216 86Q214 72 201 66 M224 96Q236 99 230 114Q231 103 224 96 M237 130Q251 135 244 146L244 139L242 142Q243 135 237 130 M250 160Q264 168 250 180Q257 169 250 160M251 192Q263 199 247 211Q256 199 251 192 M247 221Q256 226 247 233Z",
  ],
  [
    "M164 67Q182 43 198 68C213 68 203 91 217 93C247 98 217 111 232 126C251 140 219 144 238 158C254 169 223 176 242 190C255 204 223 206 241 221C256 238 227 231 235 247C213 244 240 223 221 219C204 211 229 207 213 193C201 183 231 176 217 164C201 151 226 149 210 134C201 121 218 113 192 105Z",
    "M169 61Q185 48 195 68Q183 55 169 61 M197 70Q208 71 206 88Q201 73 197 70M214 94Q236 96 225 114Q228 101 214 94 M233 129Q244 136 230 147L234 138L231 141Z M237 159Q247 165 234 178Q240 167 237 159M241 191Q250 198 234 208Q243 199 241 191 M238 220Q247 227 236 232Z",
  ],
  [
    "M164 80C177 54 203 66 199 85C196 97 226 88 218 114C213 131 242 129 226 151C213 167 244 167 225 182C209 196 237 197 223 210C211 221 242 223 222 239C230 225 202 224 216 210C229 196 200 197 215 182C226 171 203 169 216 155C227 144 199 145 208 126C216 108 187 122 189 97Q181 88 164 95Z",
    "M168 76Q186 56 196 82L190 75L191 80Q183 66 168 76M202 94Q221 97 215 114Q214 99 202 94 M221 130Q235 137 222 152Q228 140 221 130 M225 167Q237 173 222 182L226 175L224 176Z M222 195Q232 202 219 209Q226 203 222 195 M224 222Q235 230 223 236Z",
  ],
  [
    "M164 90C170 72 191 73 194 95C196 109 213 99 210 118Q211 121 208 124Q207 117 199 118Q190 116 194 102Q177 93 164 92Z",
    "M167 87Q181 67 192 96Q180 77 167 87 M196 101Q208 104 208 112Q203 104 196 101",
  ],
] as const;
function Ringlets({ id, palette }: { id: string; palette: ReturnType<typeof hairPigments> }) {
  const { base, shade, satin, deep, tip } = palette;
  return (
    <g>
      <defs>
        {ringlets.map((_, i) => (
          <linearGradient
            key={i}
            id={id + "lock" + i}
            x1={i < 6 ? ".88" : ".13"}
            x2={i < 6 ? ".03" : ".94"}
            y1=".06"
            y2={0.66 + i * 0.027}
          >
            <stop stopColor={shade} />
            <stop offset=".21" stopColor={mixHex(base, satin, 0.12)} />
            <stop offset=".52" stopColor={mixHex(base, shade, 0.38)} />
            <stop offset=".72" stopColor={base} />
            <stop offset="1" stopColor={mixHex(base, deep, 0.63)} />
          </linearGradient>
        ))}
      </defs>
      {ringlets.map(([shape, brush], i) => {
        const dir = i < 6 ? 1 : -1;
        return (
          <g key={i}>
            <path d={shape} stroke={deep} fill={shade} strokeWidth="7.3" opacity=".48" />
            <path
              d={shape}
              fill={"url(#" + id + "lock" + i + ")"}
              stroke={deep}
              strokeWidth={i % 3 === 0 ? 2.06 : 1.63}
            />
            <path d={brush} stroke={satin} strokeWidth="1.65" fill={satin} opacity=".12" />
            <path d={brush} fill={tip} opacity={i % 2 ? 0.12 : 0.095} />
            <path d={brush} fill={satin} transform={`translate(${dir * 2.73} 1.6)`} opacity=".22" />
            <path d={brush} fill={deep} transform={`translate(${dir * 5.1} 3.5)`} opacity=".46" />
          </g>
        );
      })}
      <path
        fill={ink}
        d="M164 42C162 64 167 64 164 90C160 79 163 54 164 42M164 86Q152 74 140 93Q151 81 164 93Q170 79 185 94Q180 76 164 86Z"
      />
    </g>
  );
}
// Long tapered seams define which curl passes over its neighbour. The
// narrower strokes turn in at the lit edge of that same bend.
function CurlEdges({ palette }: { palette: ReturnType<typeof hairPigments> }) {
  const { shade, tip, satin } = palette;
  return (
    <g>
      <path
        fill={ink}
        opacity=".68"
        d="
    M164 47C160 50 162 74 164 86C165 72 166 49 164 47
    M108 68C111 51 130 47 145 49C131 45 109 49 108 68
    M164 60C154 40 119 51 116 77C123 52 151 46 164 60
    M163 68C159 56 142 56 131 66C142 59 154 59 163 68
    M164 76C154 57 128 68 127 85C130 67 153 64 164 76
    M164 83C154 71 139 77 137 94C141 80 151 75 164 83
    M165 56C176 47 192 50 199 65C194 47 177 44 165 56
    M165 66 Q177 50 194 65Q178 47 165 66
    M165 76C181 60 198 76 198 91C200 74 182 56 165 76
    M165 84C180 73 188 84 190 99C191 83 181 68 165 84
    M196 65 Q212 63 215 84 Q213 61 196 65
    M214 83C240 87 208 114 241 121C210 110 243 84 214 83
    M196 86C207 96 223 89 223 114C226 87 208 94 196 86
    M126 74C116 102 93 75 109 115C89 74 116 98 126 74
    M105 92C87 110 73 96 82 129C70 96 89 107 105 92
    M114 116C119 133 81 127 98 145C85 128 122 135 114 116
    M86 131C54 142 91 153 68 166C95 154 59 140 86 131
    M84 158C47 177 99 186 77 195C104 186 53 175 84 158
    M82 178C66 195 98 197 80 214C102 199 69 196 82 178
    M87 214C101 227 74 225 88 236C78 226 102 228 87 214
    M226 116C222 135 251 126 244 149C253 127 224 132 226 116
    M212 144C253 160 209 165 238 187C213 164 257 159 212 144
    M245 153C270 168 243 173 258 186C239 173 266 168 245 153
    M233 177C254 195 217 197 239 218C223 198 257 195 233 177
    M253 185C234 200 264 207 247 219C268 208 238 200 253 185"
      />
      <path
        fill={shade}
        opacity=".54"
        d="
    M137 46Q154 34 163 53Q152 43 137 46
    M125 77C130 62 157 55 163 77C150 65 137 71 125 77
    M166 64Q185 47 197 69Q184 57 166 64
    M167 83C174 67 191 73 192 87Q179 75 167 83
    M116 95Q138 83 153 83C137 87 133 102 116 95"
      />
      <path
        fill={satin}
        opacity=".57"
        d="
    M106 91Q102 81 115 78C108 80 107 85 106 91
    M111 74C118 55 130 50 144 51C131 51 119 59 111 74
    M128 94C128 74 141 68 149 69C139 70 132 76 128 94
    M151 71Q159 71 162 80Q159 75 151 71
    M165 50Q176 33 189 46Q176 37 165 50
    M168 59Q182 47 195 64Q181 50 168 59
    M174 71Q197 68 195 97Q194 73 174 71
    M67 121Q57 137 70 150Q59 136 67 121
    M109 137C77 149 116 154 95 166C113 153 74 148 109 137
    M98 190C69 202 109 207 92 216C106 207 65 203 98 190
    M203 109C196 125 223 113 220 138C227 114 198 124 203 109
    M220 147C244 164 214 162 235 180C211 161 240 162 220 147
    M237 143C236 158 266 154 251 174C270 154 241 158 237 143"
      />
      <path
        fill={tip}
        opacity=".27"
        d="
    M89 89Q89 74 102 70Q90 72 89 89 M114 59Q121 48 132 50Q119 47 114 59
    M130 64Q135 55 147 55Q136 56 130 64 M131 85Q132 77 140 74Q135 78 131 85
    M169 47Q177 38 187 45Q179 40 169 47 M186 55Q196 58 197 69Q194 59 186 55
    M181 73Q189 74 192 85Q191 75 181 73 M220 71Q231 71 234 82Q229 74 220 71
    M70 110Q70 101 81 98Q72 102 70 110 M85 105Q76 111 82 121Q78 111 85 105
    M105 140Q92 144 104 154Q94 144 105 140 M75 166Q65 171 76 179Q62 171 75 166
    M249 106Q255 112 247 122Q253 112 249 106 M245 131Q257 134 248 146Q255 134 245 131
    M239 158Q249 162 238 172Q247 162 239 158 M70 214Q62 217 67 224Q59 217 70 214"
      />
    </g>
  );
}
// The two face-framing locks sit in front of the side curls. Paint the
// underside first, then model each change of direction along the ridge.
function FaceFramingCurls({ palette }: { palette: ReturnType<typeof hairPigments> }) {
  const { base, deep, shade, satin, tip } = palette;
  return (
    <g strokeLinejoin="round">
      <path
        fill={mixHex(base, shade, 0.32)}
        stroke={mixHex(ink, deep, 0.17)}
        strokeWidth="1.76"
        d="
   M110 107C102 114 113 123 106 130C102 134 92 133 93 142C94 151 107 154 98 161C90 166 84 164 88 175C91 181 108 182 99 191C92 197 83 196 90 205C96 211 107 210 99 217Q83 226 99 231Q93 228 101 224C116 217 98 208 102 203C106 199 115 198 109 189C101 178 93 180 104 171C119 160 98 153 107 146C114 141 122 140 117 119Q116 113 121 111
   M200 97C194 101 189 114 200 119C214 124 210 128 207 136C202 149 224 143 215 156C207 165 217 167 219 173C212 178 204 185 216 192C226 198 208 201 215 209C221 216 230 217 218 223Q209 231 225 236Q214 231 225 224C237 216 216 211 224 202C236 191 212 189 226 178C240 167 214 166 226 154C237 141 209 141 217 128C226 113 193 120 200 97"
      />
      <path
        fill={deep}
        opacity=".64"
        d="
   M116 119C114 138 97 128 97 144C98 137 118 142 116 119
   M102 151C110 165 87 161 91 173C91 166 113 169 102 151
   M104 184Q109 191 95 196C89 199 90 202 94 205C89 196 116 198 104 184
   M197 109C195 121 217 117 211 130C222 116 198 118 197 109
   M210 132C204 144 225 141 219 155C229 141 209 142 210 132
   M214 160C212 168 230 169 222 178C235 169 216 167 214 160
   M213 184C216 190 229 192 221 201C236 191 217 189 213 184"
      />
      <path
        fill={satin}
        opacity=".62"
        d="
   M112 108C100 117 122 128 99 135Q115 132 111 120Q108 113 112 108
   M109 132C93 137 89 141 103 152C91 138 106 139 109 132
   M102 160C82 168 86 174 100 181C84 170 97 169 102 160
   M103 189C95 197 81 198 99 209C87 198 102 198 103 189
   M103 215Q89 222 95 227Q92 224 103 215
   M198 106C195 119 225 114 214 130C221 116 194 122 198 106
   M214 139C221 144 238 145 221 158C234 143 212 150 214 139
   M221 165Q237 172 219 181Q232 173 221 165
   M217 188Q233 194 219 203Q229 195 217 188
   M220 210Q236 220 218 225Q231 219 220 210"
      />
      <path
        fill={tip}
        opacity=".22"
        d="
   M103 135Q91 139 97 145Q94 140 103 135 M96 164Q84 169 94 176Q87 169 96 164
   M96 195Q85 200 96 205Q88 200 96 195 M201 115Q216 118 216 124Q216 119 201 115
   M221 143Q234 147 223 154Q231 147 221 143 M223 167Q233 171 224 177Q230 170 223 167"
      />
    </g>
  );
}
function Tendrils() {
  return (
    <g stroke={ink} strokeWidth="2.15" fill="none" strokeLinecap="round">
      <path d="M110 58Q107 66 97 66 M71 119Q60 122 61 127 M59 149C53 144 50 154 59 157M49 178C40 178 45 190 55 186 M55 193Q44 197 49 207 M219 61Q230 62 226 70 M262 150Q277 155 273 166M266 185Q275 190 276 179 " />
    </g>
  );
}
function Underside({
  palette,
  straight,
}: {
  palette: ReturnType<typeof hairPigments>;
  straight: boolean;
}) {
  const { base, shade, deep } = palette;
  return (
    <g>
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? "translate(120 0) scale(-1 1)" : undefined}>
          <path d="M28 53L54 65V103L26 101Z" fill={deep} />
          {straight ? (
            <>
              <path d="M29 63Q44 76 39 106L26 117Z" fill={shade} />
              <path
                d="M33 57Q34 90 32 117Q37 94 33 57 M34 68Q36 89 39 106Q38 79 34 68"
                fill={base}
              />
            </>
          ) : (
            <>
              <path d="M27 53C37 80 52 76 42 94Q36 103 44 107L24 112Z" fill={shade} />
              <path
                d="M29 62C39 87 49 74 38 104C35 111 38 115 40 117Q30 116 27 105Z"
                fill={base}
                opacity=".39"
              />
              <path
                d="M27 55C30 73 51 80 38 99Q35 102 38 111C32 105 43 94 38 83Q29 72 27 55M34 103 C34 92 44 83 29 72 C40 85 30 90 34 103"
                fill={ink}
                opacity=".8"
              />
              <path d="M36 69C43 79 52 86 44 97C47 85 43 83 36 69Z" fill={shade} />
            </>
          )}
        </g>
      ))}
    </g>
  );
}

export function Salon({ look, back }: { look: BartenderLook; back: boolean }) {
  const id = "hair" + useId().replace(/\W/g, "");
  const cut = look.hair;
  const { outline, top, width, back: kind, seams } = frames[cut];
  const face = faceGeometry(look);
  // Keep the widest curls and both buns clear of the round frame at maximum face width.
  const ratio = 1 + (face.templeWidth - 26) * 0.028;
  const around =
    cut === "double-buns"
      ? `translate(60 0) scale(${ratio * 0.9} 1) translate(-60 0)`
      : `translate(60 0) scale(${kind === "cascade" ? Math.min(1.043, ratio / 1.0364) : ratio} 1) translate(-60 0)`;
  const tailored = look.outfit === "vest" || look.outfit === "tuxedo";
  const front =
    kind === "cascade" ? around + " translate(60 0) scale(.51852) translate(-160 -33.82)" : around;
  const palette = hairPigments(look);
  const { base, shade, deep, satin, tip } = palette;
  const sideLock = tucked[cut];
  if (back)
    return (
      <g data-hair-layer="back" transform={around}>
        <path
          d={linings[kind]}
          fill={shade}
          stroke={ink}
          strokeLinejoin="round"
          strokeWidth="1.76"
        />
        {kind === "cascade" &&
          [false, true].map((right) => (
            <g key={String(right)} transform={right ? "translate(120 0) scale(-1 1)" : undefined}>
              <path fill={deep} d="M60 21Q31 28 24 72L27 99Q44 103 60 98Z" />
              <path
                fill={shade}
                d="M29 63C47 79 27 80 39 88Q44 91 39 96Q37 99 41 101L32 104Z M40 70C57 86 39 85 47 94Q49 97 47 99Q48 97 45 94Q40 90 44 85Q46 81 40 70"
              />
              <path
                fill={base}
                opacity=".34"
                d="M34 75Q40 78 37 83Q37 80 34 75 M37 89Q41 91 37 96Q37.5 92 37 89Z"
              />
            </g>
          ))}
        {kind === "drape" && <Underside palette={palette} straight={cut === "sleek-straight"} />}
        {sideLock &&
          [0, 1].map((i) => (
            <path
              key={i}
              transform={i ? "translate(120 0) scale(-1 1)" : undefined}
              d={sideLock}
              fill={base}
              stroke={ink}
              strokeWidth="1.34"
            />
          ))}
      </g>
    );
  const anchor = top > 50 ? 37 : top >= 45 ? 34 : 33;
  const height = Math.min(cut === "side-braid" ? 0.81 : 0.772, (anchor - 3.4) / top);
  const paint = kind === "cascade" ? null : hairLight(cut);
  const strand = strands[cut];
  const closedUp = kind === "cascade";
  const short = kind === "crop" || kind === "pixie";
  return (
    <g data-hair-layer="front" data-style={cut} strokeLinejoin="round">
      <defs>
        <linearGradient id={id + "light"} x1=".14" y1=".03" x2=".39" y2=".96">
          <stop stopColor={mixHex(base, satin, 0.33)} />
          <stop offset=".22" stopColor={base} />
          <stop offset=".53" stopColor={mixHex(base, shade, 0.53)} />
          <stop offset=".78" stopColor={base} />
          <stop offset="1" stopColor={mixHex(base, shade, 0.7)} />
        </linearGradient>
        <radialGradient id={id + "shine"} cx=".43" cy=".18" r=".68">
          <stop stopColor={tip} stopOpacity=".024" />
          <stop offset=".37" stopColor={satin} stopOpacity=".028" />
          <stop offset="1" stopColor={deep} stopOpacity=".126" />
        </radialGradient>
        <clipPath id={id + "brow"}>
          <path d={face.path} />
        </clipPath>
        {closedUp && tailored && (
          <clipPath id={id + "shoulder"}>
            <path d="M0 0H314V314H256 Q239 244 181 228H139Q81 242 66 314H0Z" />
          </clipPath>
        )}
        <clipPath id={id + "shape"}>
          <path d={outline} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}brow)`} fill="#711d09">
        <g transform={front}>
          <path transform="translate(0 4.4)" d={outline} opacity=".028" />
          <path transform="translate(0 3.15)" d={outline} opacity=".046" />
          <path transform="translate(0 1.98)" d={outline} opacity=".096" />
        </g>
      </g>
      <g transform={front} clipPath={closedUp && tailored ? "url(#" + id + "shoulder)" : undefined}>
        <path d={outline} fill={`url(#${id}light)`} />
        <g clipPath={`url(#${id}shape)`}>
          <path d={outline} stroke={deep} opacity=".57" strokeWidth="4.3" fill="none" />
          {paint && (
            <g transform={`translate(60 ${anchor}) scale(${width} ${height})`}>
              <path d={paint.shade} fill={deep} opacity=".49" />
              <path d={paint.body} fill={base} opacity=".68" />
              <path d={paint.sheen} fill={satin} opacity=".43" />
              <path d={paint.edge} fill={ink} opacity=".36" />
              <path d={paint.rim} fill={ink} opacity=".81" />
              <path d={paint.threads} fill={tip} opacity=".23" />
              <path d={paint.glints} fill={tip} opacity=".24" />
              <path d={paint.flecks} fill={tip} opacity={short ? ".4" : ".27"} />
            </g>
          )}
          {cut === "long-waves" &&
            [false, true].map((i) => (
              <g key={String(i)} transform={i ? "translate(120 0) scale(-1 1)" : undefined}>
                <path
                  d="M61 29C48 11 37 39 29 42Q34 37 37 31C46 18 56 14 61 29Z"
                  fill={shade}
                  opacity=".41"
                />
                <path
                  d="M31 31C35 20 44 9 54 13 C43 12 37 22 31 31 M18 59 C12 71 30 71 19 90C28 70 7 76 18 59"
                  fill={satin}
                  opacity=".67"
                />
                <path
                  d="M31 36 Q35 28 42 24L39 27L40.5 26.8L36 31 L36.4 29.9Z M19 92L20 89L16 92L19 87L18.8 89L23 85Z"
                  fill={tip}
                  opacity=".34"
                />
              </g>
            ))}
          {seams && <path d={seams} fill={ink} opacity=".83" />}
          {cut === "classic-sweep" && (
            <g>
              <path
                fill={ink}
                opacity=".73"
                d="M43 23C50 0 77 9 91 24C75 10 52 3 43 23 M45 25C60 10 80 42 98 35C81 45 60 12 45 25 M39 18C32 18 30 41 21 37Q29 38 33 26Q38 18 39 18 M32 48Q36 42 37 34Q37 44 32 48 M71 33Q81 44 96 42Q82 47 71 33"
              />
              <path
                fill={tip}
                opacity=".33"
                d="M49 13Q60 5 75 15Q62 8 49 13M67 16Q73 18 79 24L76 22L79 25L74 22L75 22L70 18L73 19 M79 22L87 29L83 26L83.5 27L81 25M49 25Q57 21 65 29Q56 23 49 25 M35 19Q32 22 29 33Q33 22 35 19 M28 34Q31 30 31 28L28 31Z M77 38Q84 42 92 41Q86 43 77 38"
              />
              <path
                fill={satin}
                opacity=".73"
                d="M45 19C60 -7 89 31 94 32 C86 29 62 -3 45 19 M24 42C32 42 38 26 37 24C36 34 29 40 24 42"
              />
            </g>
          )}
          {cut === "quiff" && (
            <g>
              <path
                fill={ink}
                opacity=".7"
                d="M35 29C27 18 54 1 74 10C55 3 29 21 35 29 M39 27C43 10 75 9 79 19C71 11 45 12 39 27 M53 30C57 19 75 19 78 29C72 20 57 24 53 30 M79 37C74 30 66 30 61 32Q73 26 79 37 M80 33Q87 20 96 32Q86 17 80 33 M82 39Q89 40 88 50Q87 42 82 39 M27 40Q30 46 33 42Q31 47 27 40"
              />
              <path
                fill={satin}
                opacity=".61"
                d="M29 36Q34 37 41 33Q37 37 29 36M37 23Q43 9 66 10Q45 10 37 23 M49 27Q55 13 73 19Q56 15 49 27 M84 25Q94 21 96 30Q93 23 84 25"
              />
              <path
                fill={tip}
                opacity=".35"
                d="M29 26Q35 32 41 31Q34 33 29 26 M36 18Q42 11 51 10Q43 11 36 18M44 13L49 10L46 13L51 11L45 14L46 13 M42 21Q45 16 51 15L46 18L48 18Z M50 23Q54 19 61 18Q54 18 50 23M58 26Q62 22 68 23Q63 23 58 26 M78 39Q80 43 76 47Q78 43 78 39M85 20Q93 18 95 25Q92 20 85 20"
              />
            </g>
          )}
          {closedUp && (
            <>
              <Ringlets id={id} palette={palette} />
              <g fillRule="evenodd">
                <path d={cascadeInk.partings} fill={mixHex("#070304", deep, 0.23)} opacity=".85" />
                <path d={cascadeInk.ridges} fill={mixHex(base, satin, 0.085)} opacity=".85" />
                <path
                  d={cascadeInk.light}
                  fill={mixHex(base, satin, 0.49)}
                  opacity=".82"
                  stroke={satin}
                  strokeWidth=".73"
                  strokeOpacity=".19"
                />
                <path d={cascadeInk.glints} fill={mixHex(satin, tip, 0.19)} opacity=".88" />
              </g>
              <CurlEdges palette={palette} />
              <FaceFramingCurls palette={palette} />
            </>
          )}
          {(cut === "side-braid" || cut === "braided-crown") && (
            <g transform={`translate(60 ${anchor}) scale(${width} ${height})`}>
              <Plait id={id} crown={cut === "braided-crown"} palette={palette} />
            </g>
          )}
          {cut === "high-ponytail" && (
            <path
              d="M53 15C57 9 76 12 80 21 Q65 14 53 17Z"
              stroke={ink}
              fill="#281c20"
              strokeWidth="1.3"
            />
          )}
          {["man-bun", "high-bun", "half-up-bun", "messy-bun"].includes(cut) && (
            <path
              d="M42 19 C44 13 73 12 78 19Q56 16 42 19Z"
              stroke={ink}
              fill={mixHex(shade, satin, 0.45)}
              strokeWidth="1.28"
            />
          )}
        </g>
        <path d={outline} fill={"url(#" + id + "shine)"} />
        <path
          d={outline}
          fill="none"
          stroke={ink}
          strokeWidth={closedUp ? 3.04 : short ? 1.79 : 1.85}
        />
        {closedUp && <Tendrils />}{" "}
        {strand &&
          [0, 1].map((i) =>
            i && cut === "elegant-updo" ? null : (
              <path
                key={i}
                transform={i ? "translate(120 0) scale(-1 1)" : undefined}
                d={strand}
                fill={base}
                stroke={ink}
                strokeWidth="1.34"
              />
            ),
          )}
      </g>
    </g>
  );
}
