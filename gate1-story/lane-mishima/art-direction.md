# Gate 1 — Art Direction · Mishima Lane

> Two directions, fully specced: **(A) pixel art** and **(B) chibi Japanese**.
> Shared constants first, then each direction in full (palette, type, sprites,
> scenes, UI, music/SFX, cost, gains, risks), then the recommendation and the
> decision rule. All character casting/props/silhouettes come from
> `characters.md` §6. No code, no build — this is the spec a builder would work
> from.

---

## 0. Shared constants (both directions)

**What already exists (the audit):** Soviet-constructivist poster identity —
red `#C1121F`, black `#0A0A0A`, cream `#F2E8DC`/`#fdf6ea`/`#f4ecdc`; heavy
condensed display + Inter body (Inter 400/600/700 cyrillic+latin woff2 and
Unbounded already shipped in `src/fonts/`); Canvas 2D board with beveled red
blocks, dark-red mistake blocks `#6e2731`, ghost landing preview, squash
animation, particle bursts; DOM lane cards; Web Audio synth SFX (`tone()` bus,
zero files); Piper TTS + SpeechSynthesis fallback; one-screen 390×844 mobile
layout; desktop side panels ≥900px; intro/pause/toast overlay patterns.

**Hard rules (both directions):**

1. **Cyrillic is always real DOM text.** Never baked into backgrounds or
   sprites — no shop signs, no lettered book spines, no painted headlines in
   art. (Asset-requirements law, carried into the story mode.) Art QC assert:
   every background is text-free; every glyph is DOM.
2. **390×844 one screen survives.** Dialogue is an overlay over the *paused*
   board (the existing pause infra + intro-card pattern), never a page navigation.
   Board shrinks to a strip behind the dialogue box or holds paused beneath it.
3. **Offline-first.** All art ships in the bundle (or lazy-loaded from the same
   origin); no runtime font/CDN downloads; audio is synth-first, files only
   CC0/OFL with license text beside the file.
4. **Two-world palettes, one constant.** Dubai (warm: sand, terracotta, Gulf
   turquoise, dusk gold) and Moscow/Russia (cool: slate, snow, concrete, factory
   rust) — with the **protocol red `#C1121F` constant in every scene** (the
   terminal, the blocks, the father's pen, the stamp). Cream `#F2E8DC` is the
   paper.
5. **The board stays severe.** In both directions the falling-block board keeps
   its constructivist geometry — hard edges, protocol red, no rounding, no
   gloss. The characters carry the warmth; the machine stays the machine.
6. **No render-side names** in any player-facing material (the PO firewall);
   asset provenance notes live in `assets/LICENSES.md`, not in art.
7. **Reduced motion respected** (the existing `prefers-reduced-motion` checks
   extend to portrait blinks/parallax).

**Scene inventory (both directions — 10 backgrounds):**

| # | Scene | World | Light variant |
|---|---|---|---|
| 1 | Restoration studio, Al Quoz (interior) | Dubai | day / evening |
| 2 | Rooftop, proposal | Dubai | dusk / night |
| 3 | The father's hotel suite, dinner | Dubai (neutral) | evening |
| 4 | Deira bookstall | Dubai | day |
| 5 | Corniche at night | Dubai | night |
| 6 | Moscow factory, test stand (flashback) | Russia | day, dusty light |
| 7 | Moscow courtyard, winter (flashback) | Russia | grey day |
| 8 | Moscow flat, kitchen (flashback) | Russia | evening, lamp |
| 9 | Suite again — "round two" (epilogue) | Dubai | evening, re-lit |
| 10 | Title/menu — the constructivist poster + terminal | both | — |

---

## A. DIRECTION A — PIXEL ART ("the protocol terminal at 4×")

### A.1 Concept

Hi-bit pixel VN: painted pixel backgrounds at low base resolution, integer-scaled
to the viewport; pixel bust portraits for dialogue; the existing canvas board
reskinned with hard pixel bevels. The look's promise: **a 1970s test-stand
manual meets a modern pixel VN** — the father's world is grids, tolerances, and
one red pen; the pixel grid *is* the protocol.

### A.2 Resolution and scaling

- Backgrounds painted at **480×270** base, integer-scaled ×2/×3/×4 (960×540 …
  1920×1080) with letterbox — crisp pixels at every viewport, no filtering.
- Bust portraits drawn at base **120×150**, displayed ×3–×4 (360–480 px tall on
  desktop; ×2 on 390px mobile). Pixel-perfect, nearest-neighbor.
- Board: canvas stays vector/DPR-backed (existing), but block bevels become
  **hard 1–2px pixel edges** (no gradient softness); pile blocks read as
  stamped deviation slips.

### A.3 Palette

- **Protocol constants (every scene):** red `#C1121F`, cream `#F2E8DC`, black
  `#0A0A0A`, grey `#6E6E6E`.
- **Dubai scenes (16–24 colors each):** sand `#E8C99B`, terracotta `#C96F4A`,
  Gulf turquoise `#2E8C8C`, dusk gold `#F2B24E`, palm green `#4A6E4E`, night
  indigo `#23233A`.
- **Moscow scenes:** slate `#5A6472`, snow `#E8EBF0`, concrete `#9A9A94`,
  factory rust `#8C4A32`, lamp amber `#E8A84E`, birch white `#F0F0EA`.
- **Day/dusk/night tints** are cheap: one background, three tint variants
  (hue-shift + value), not three paintings.

### A.4 Type

- **Headings/HUD:** a pixel font **with verified Cyrillic coverage** — candidates
  flagged for verification: *Pixelify Sans*, *Handjet*, *Tiny5*. Rule: if any
  candidate lacks full Cyrillic, it is used for **Latin/numerals only** and
  Cyrillic headings fall back to Unbounded (already shipped). Verify before
  commit; the font is a gate, not a preference.
- **Body/dialogue:** existing **Inter** (cyrillic woff2 shipped) — dialogue text
  is DOM, so any font works; the pixel font is for chrome (HUD labels, journal
  headers, stamps), never for paragraphs.
- **Gloss line:** Inter 400, grey, the established `.gloss` pattern.

### A.5 Sprites and characters

- **Bust portraits** (head + shoulders), 6–8 expression frames each,
  eyebrow-driven acting (the borrowed chibi grammar — see recommendation):
  - **Mazen:** neutral / earnest / fumble / focus / wry / tired / resolve.
    Watch on the left wrist always visible; book-bag strap over one shoulder.
  - **Masha:** neutral / warm / dry-smile / skeptical / proud / slip-smile /
    worried / the-one-almost-smile. Pencil in hair; bone folder in hand at the
    bench; red cord bracelet.
  - **Father:** neutral / skepticism / log-tap (pen, eyes down) / the-factory-
    story (eyes far) / the-one-almost-smile. Folio edge visible at frame bottom;
    glasses chain. **Stiff by design** — his acting is eyebrows and the pen tap;
    no body bounce (limited animation is characterization).
- **Outfits:** one per character for Gate 1 (studio linen / rooftop-evening /
  suite-dinner variants are tint swaps on the same bust, not new paintings).
- **Board reskin:** lane cards get 1px pixel borders + the stamp motif; the
  falling block keeps `-ла` DOM-adjacent canvas text (canvas text is fine — it
  is real text, not baked art); the next-block preview becomes a small stamped
  chip.

### A.6 Scenes (the 10 backgrounds)

Painted at 480×270, 16–24 colors, **text-free** (rule 1): the studio's shelves
hold spines with no legible titles (or only color bands); the bookstall's
posters are shapes; the factory is silhouettes and light. Depth via 2–3 parallax
layers (foreground bench/railing, midground, skyline/window) — parallax is the
only "animation," off under reduced motion.

### A.7 UI treatment

- **Dialogue box:** cream paper card, red rule under the name plate, 1px pixel
  border, soft drop shadow; name plate = speaker color (Mazen warm tan, Masha
  cream + red thread, father slate); gloss line beneath; typewriter reveal with
  reduced-motion fallback (instant).
- **Journal:** the protocol dossier — folder pages, the father's log table, the
  address-form record, stamps («ПРИНЯТО» / «ПОВТОР») as pixel rubber stamps.
- **Menus:** the folio opening — protocol select as dossier tabs (reuses the
  `levels.js` registry visually).
- **HUD:** existing layout, pixel-chrome reskin; the freeze pill becomes a small
  «поправка» stamp chip.

### A.8 Music / SFX

- **SFX stay 100% Web Audio synth** (the existing `tone()` bus — zero files,
  offline-clean): the stingers reskinned as "pixel blip" family (square-wave
  pulses, shorter decay); the game-over triad becomes a factory-horn-ish minor
  fall.
- **Music:** chip-noir — a 3-note ostinato for the father's motif (square wave,
  low), a gentle triangle arpeggio for Masha, silence for Mazen (the player).
  Two loops max for Gate 1 (suite/dinner, studio/day), synthesized or CC0;
  licensing law applies to any file.

### A.9 Cost / gains / risks

- **Cost:** backgrounds 10 × 3–5 h = 30–50 h; busts 3 chars × 6–8 expr × 1.5–2 h
  = 27–48 h; board/UI reskin 20–30 h; tint variants ~10 h. **Total ~90–140
  artist-hours** (commissioned) or solo-dev + AI-assist with human cleanup.
  Assets are palette-indexed PNGs — **< 2 MB total**, trivial for offline.
- **Gains:** unity with the constructivist geometry (pixels ↔ poster blocks ↔
  the grid motif); integer-crisp on 390px; offline-cheap; synth audio stays
  zero-file; timelessness; the father's severity survives pixel austerity (the
  medium *is* his tolerance grid).
- **Risks:** pixel Cyrillic fonts are rare (mitigation: DOM text + Unbounded
  fallback, verify-first); weak-artist "cheap pixel" look (mitigation: style
  bible + one artist, backgrounds before sprites); static VN feel (mitigation:
  parallax + blink + tint swaps — limited animation is the idiom, not a
  compromise); board reskin creep (mitigation: bevels + borders only, geometry
  untouched).

---

## B. DIRECTION B — CHIBI JAPANESE ("the protocol as a diary")

### B.1 Concept

Chibi bust portraits with big expressive faces over painted (gouache/anime-bg)
backgrounds; rounded diary UI; rubber stamps as stickers. The look's promise:
**a Russian family's story told with Japanese mobile-game charm** — the stern
father rendered chibi *and kept severe* is the direction's central tension, and
its central charm.

### B.2 Style

- Chibi busts: head ≈ 55–60% of total height; soft line art; cel shading;
  **12–16 expression frames per character** (the expressiveness is the point):
  neutral, smile, wry, smug, pout, anger, shock, tears, sweat, lightbulb,
  sleep, heart-eyes (Masha-only, used once), the-father's set is narrower and
  stiffer (see below).
- Backgrounds: painted soft-gouache / anime-bg style, warm gradients, 16:9,
  full-res painted (not pixel) — the contrast with the severe board is the
  point.
- **Animation:** bounce/shake/sweat-drop tweens on the portraits (cheap, no
  frame-by-frame); the father gets **limited animation** — mostly still, acting
  through eyebrows and the pen tap; his chibi is *austere* (small angry lines,
  the folio always in frame). The comedy is that he is chibi AND severe — the
  tension IS the charm, never a gag.

### B.3 Palette

- Protocol constants identical (red/cream/black).
- **Dubai:** sunset coral `#E8845E`, gold `#F2B24E`, Gulf teal `#2E8C8C`, palm
  `#4A6E4E`, night plum `#3A2E4A` — warmer and more saturated than direction A.
- **Moscow:** blue-snow `#B8C4D8`, slate `#5A6472`, lamp amber, birch white,
  factory rust — melancholy-blue illustration.
- Character tie-ins: Masha carries the red thread (her bracelet + the stamp
  motif); the father carries slate + the pen.

### B.4 Type

- **Headings:** **Unbounded** (already shipped, geometric, rounded, Cyrillic
  verified — it is the natural chibi display face).
- **Body/dialogue:** Inter (shipped) inside rounded speech bubbles; a rounded
  gothic for bubble text is a candidate (Nunito-class, Cyrillic coverage
  flagged for verification) — fallback: Inter at bubble sizes.
- **Name plates:** rounded chips, speaker-color borders.

### B.5 Sprites and characters

- Expression sheets: 3 chars × 12–16 = **36–48 drawings** — the direction's
  biggest cost line. Masha gets the widest sheet (her face carries the warmth);
  Mazen the middle; the father the narrowest-but-stiffest (his sheet is the
  character study).
- Reaction interstitials: full-screen chibi reaction cards between protocols
  (the "gacha pull" delight) — a direction-B-only affordance.
- Board reskin: blocks keep geometry, gain soft shadow + 2px corner radius
  (canvas `roundRect`); the frame becomes a diary/terminal hybrid; the stamp
  motif lives here as **stickers** on the journal pages.

### B.6 Scenes

Same 10 backgrounds, painted (not pixel), soft-gouache; the father's suite is
the only "neutral" set — warm coral light, the folio on the table's right.
Parallax/pan is optional here (painted bgs pan gently; reduced-motion off).

### B.7 UI treatment

- **Speech bubbles** with speaker-color borders + rounded name chips; gloss line
  inside the bubble, smaller.
- **Journal = diary page:** stickers, stamps, washi-tape chapter tabs, the
  address-form record as a handwritten margin note.
- **Menus:** the folio as a diary cover; protocol tabs as sticker tabs.
- **HUD:** rounded cards; the freeze pill becomes a «поправка» sticker.

### B.8 Music / SFX

- **Needs real audio** (the direction's promise is warmth): 6–8 loops — Dubai
  theme (guitar/piano), Moscow theme (accordion/piano), the father's waltz
  (stately, occasionally detunes into comedy), the verdict sting, the studio
  day loop. Commissioned or CC0/OFL-sourced; licensing law applies.
- **SFX:** marimba/celesta/glockenspiel family; the existing synth bus stays for
  the board (zero-file), music is the file-cost line.
- **Voice (optional):** Piper TTS on key lines only (the father's verdicts,
  Masha's letters), flagged machine-vs-human per asset-requirements.

### B.9 Cost / gains / risks

- **Cost:** expression sheets 36–48 drawings × 2–3 h = 72–144 h; painted
  backgrounds 10 × 5–8 h = 50–80 h; UI kit 25–40 h; audio 6–8 loops
  (~200–400 USD commissioned or CC0 sourcing) + mixing 10 h. **Total ~160–280
  artist-hours — roughly 2× direction A** — plus the audio licensing line.
- **Gains:** emotional readability (the story IS the product now); mobile charm;
  reaction-face memeability; the "Japanese style" market hook; the father's
  severity softened into charm (a risk and a gain — see below).
- **Risks:** **tonal clash** with the constructivist poster identity (mitigation:
  poster for title/menu, chibi for story mode — the two live in separate
  registers); **AI-slop chibi** (mitigation: style bible + expression
  turnarounds, one artist); **audio asset cost/licensing** (mitigation: CC0
  sourcing first, commission later); **chibi + Tetris board dissonance**
  (mitigation: board stays severe — rule 5; the contrast is the design);
  **father-as-mascot drift** (mitigation: his limited-animation stiffness is
  law; he never bounces).

---

## C. RECOMMENDATION

**Direction A (pixel) as the production spine, with direction B's expression
grammar borrowed** — the defined hybrid:

- Pixel world + board + 100% synth audio (direction A's spine: cheap, offline,
  unified, integer-crisp on 390px).
- Bust portraits that **act at chibi expressiveness** — eyebrow-driven, 8
  frames, borrowed from B's expression sheets (A's cost, B's warmth).
- The stamp motif («ПРИНЯТО» / «ПОВТОР») as the verdict language — it works in
  both directions and is the story's visual thesis.
- The board stays severe and constructivist in both; the characters carry the
  warmth.

**Why A over B:** the story game's load-bearing wall is *production discipline +
offline cohesion* — pixel art is ~half the hours, stays zero-file on audio, and
does not fight the existing poster identity. B's charm is real but costs 2× and
imports an audio licensing line and a tonal-clash risk for a benefit (expressive
faces) that A captures at 60% through borrowed expression acting.

**Decision rule for the PO:** if the priority is **character-forward marketing
and charm** (reaction faces, the Japanese-style hook, memeability) → **B**. If
the priority is **a finished, offline-clean, cohesive story game on a real
budget** → **A** (recommended). The hybrid above is what A-with-B-grammar means
in practice; it is not a third direction, it is A executed with B's faces.

**Cost/risk summary:**

| | A (pixel + borrowed acting) | B (chibi full) |
|---|---|---|
| Artist-hours | ~90–140 | ~160–280 |
| Audio | 0 files (synth) | 6–8 loops (+licensing) |
| Bundle size | < 2 MB | ~5–15 MB |
| Identity clash | low (unified) | medium (poster vs chibi) |
| Expressiveness | medium-high (8 frames) | high (12–16 frames) |
| Mobile 390px | integer-crisp | soft, painted |
| Father's severity | survives (austerity) | tension = charm (risk of mascot drift) |
| Riskiest line | pixel Cyrillic fonts (verify-first) | AI-slop chibi (style bible) |