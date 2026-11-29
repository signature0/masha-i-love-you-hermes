# Asset Requirements — Падеж (Padezh) & Russian-teaching game line

Studio OS asset documentation. Rule for the whole line: **all Cyrillic is real HTML
text, never baked into images** (accessibility + text scaling + no font-baking cost).

## v1 (Level 1 build) — ZERO external assets
| Asset | Status | Note |
|---|---|---|
| Fonts | system stack | heavy condensed sans for headings (system-ui/Impact class), plain sans body |
| Graphics | pure CSS/SVG shapes inline | constructivist blocks, diagonals, star; no bitmaps |
| Sound | none in v1 | non-goal per spec |

## v1.1+ documented needs (when PO green-lights polish)
### Graphics
1. **Logo lockup** "ПАДЕЖ" — constructivist stencil wordmark + falling-block glyph; deliver SVG (light + dark). ~1 file.
2. **App icons / OG card** 512, 192, 1200×630 — reuse logo on red diagonal field. Cyrillic OUT of raster; render as text overlay in HTML for OG too if possible.
3. **Background texture**: paper-grain noise tile (SVG feTurbulence, ~2 KB) for poster feel.
4. **Level thumbnails** (one per future level): geometric icon (blocks/case-robots/bus/cards), same palette tokens: red #C1121F, black #0A0A0A, cream #F2E8DC, accent grey.

### Sound (all optional, short loops, < 3 s, CC0 or self-made)
| Cue | Spec | Source plan |
|---|---|---|
| success stinger | 150–250 ms, brass-ish hit | synthesise locally (WebAudio) — zero files preferred |
| error thud | 100 ms low square | WebAudio |
| game over | descending minor triad | WebAudio |
| word pronunciation | per verb past-forms audio (.mp3/.ogg), 30 verbs × 4 forms = 120 clips | human recording or vetted TTS (e.g. local Kokoro ru); MUST be flagged machine vs human in data file |

### Data/content assets (the real product)
- `data/levelN-*.json` per level with `review_status` field; native-speaker sign-off recorded in decisions/ledger.md before any file flips to "verified".
- Spot-check list per level (`data/spot-check-list.txt`) delivered to PO for the Russian speaker.

## Licensing law
Any third-party sound/font: CC0/MIT/OFL only, license text stored next to file in
assets/LICENSES.md. No Google Fonts downloads at runtime (offline requirement).
