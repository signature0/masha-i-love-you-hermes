# Art Direction — Hermes Lane

## Direction A — Pixel art (PRIMARY)
- Grid: 16px tiles, 24px character sprites. Palette locked: red #C1121F,
  black #111111, cream #F3E9D2, plus one warm grey for Dubai stone. No new hues
  without a PO-approved ADR.
- Scenes: Dubai skyline strip (Act I), video-call frame (Act II), St. Petersburg
  square with snow dust (Act III). All tileable, no parallax dependency.
- UI: constructivist diagonals in CSS, chunky blocks for falling endings,
  Cyrillic always real DOM text. Type: heavy uppercase display + readable body.
- Audio: Web Audio blips (existing), one ambient loop per act (synthesised),
  TTS voice toggle retained. No music files required.
- Cost: lowest. Sprites are few (3 characters, ~6 poses each). Risk: low.

## Direction B — Chibi Japanese
- Same layouts, same palette, same UI geometry. Characters: 2.5-head proportions,
  soft cel shading, clean line art, expressive eyes. Backgrounds: flat with
  strong diagonals, limited gradients.
- Costs: 2–3x sprite cost per character (more poses read better); backgrounds
  need hand-drawn passes. Risk: drift toward generic cute — mitigate with the
  locked palette and the father as the visual anchor (he stays angular in both).
- Gain: warmth, shareability, emotional readability for Masha's scenes.

## Recommendation
Ship pixel first (it is the current game's identity and cheapest to produce),
chibi as a switchable skin reusing all layout and engine code. Skin switch =
asset set swap only. No second engine, no second UI.
