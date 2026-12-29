# Art Direction — Two Complete Directions

## Shared constraints

- Cyrillic is always real text in the DOM. Generated images, sprite sheets, and backgrounds contain no baked Cyrillic, including dialogue, prompts, and UI labels.
- The game remains playable at a 390px mobile width and with a keyboard. Dialogue and controls use DOM elements with visible focus, readable contrast, touch targets, and reduced-motion support.
- Assets are offline-first. Fonts and audio must have local fallbacks; no account, backend, paywall, or network request is required for play.
- Player-facing material uses only Mazen, Masha, and the father's established names. Render-side names such as Woodman, c2002, and SARSOR never appear in player-facing material.
- Russian strings remain **NEEDS HUMAN REVIEW** until native-speaker sign-off. Art does not become a source of linguistic authority.

## Direction A — Pixel Art

**Aesthetic:** A restrained 16-bit-inspired 2D style with crisp edges, deliberate silhouettes, and expressive character busts. It should feel warm and story-driven, not like a generic retro demo.

- **Palette:** ink `#17233B`; deep blue `#24365B`; slate `#46617A`; cream `#F7F1E3`; gold `#E9B44C`; terracotta `#C96F4A`; teal `#3A9D9A`; rose `#D9788C`; off-white `#FFFDF7`. Use ink on cream and off-white on deep blue for primary text pairings; verify final contrast at implementation.
- **Type:** DOM UI uses a bundled open-licensed Cyrillic-capable sans-serif, with `system-ui` as the offline fallback. A pixel display face may be used only for decorative Latin numerals or non-text decoration; it is never the sole renderer of Russian.
- **Sprites:** 32×32 or 48×48 game tiles, compact character sprites with two-frame idle loops, and 64×64 or 96×96 dialogue busts. Use a small set of clear gestures—listen, encourage, approve, reconsider—rather than many subtle frames. Scale with nearest-neighbor sampling.
- **Scenes:** Three key scenes are sufficient for the first slice: a Dubai evening meeting with a stylized skyline; a formal father-test interior with a table and window light; and a proposal scene at dawn. A separate gameplay board uses the same palette. Later expansion can add a Russian interior without changing the system.
- **UI:** DOM dialogue panels with square or lightly rounded corners, high-contrast text, large buttons, and a persistent keyboard-focus treatment. The Canvas remains the game board; it does not render essential text.
- **Music/SFX:** Short synthesized arpeggios, soft percussion, and distinct success, retry, and approval cues. Keep loops quiet enough for dialogue and provide a mute control.
- **Cost:** Low to medium asset cost; compatible with the existing Canvas 2D approach and easier to keep small for offline play.
- **Risk:** Limited facial detail can flatten emotional beats. Mitigate with distinct silhouettes, bust close-ups, and a few intentional expression states.

## Direction B — Chibi Japanese Style

**Aesthetic:** Soft 2D chibi characters with large heads, approximately 3:1 body proportions, rounded shapes, cel-like shading, and warmer scene lighting. The Japanese style is a visual language, not a reason to change the characters' cultural identities.

- **Palette:** ink `#252A3A`; warm ivory `#FFF8EE`; sky `#79B7D9`; sand `#E7C98F`; rose `#E88C9A`; teal `#4FA8A0`; plum `#76506F`; gold `#F2C14E`. Use ink on ivory for body copy and ivory on plum or ink for primary panels; verify final contrast.
- **Type:** DOM UI uses a rounded, open-licensed Cyrillic-capable sans-serif with a system fallback. Decorative lettering is limited to non-Cyrillic numerals or icons and is never baked into generated art.
- **Sprites:** 128×128 or 192×192 character sprites with two-frame idle loops and four to eight expression/gesture poses. Use simplified game pieces and larger dialogue portraits. Backgrounds may be more detailed, but remain offline-friendly and support reduced motion.
- **Scenes:** The same three story beats—Dubai meeting, father-test interior, and proposal—receive warmer, more detailed backgrounds with soft skyline silhouettes and expressive character staging. Gameplay remains readable at mobile size.
- **UI:** DOM cards with rounded corners, generous spacing, large touch targets, clear focus rings, and restrained shadows. Dialogue text stays selectable, scalable, and accessible.
- **Music/SFX:** Warm acoustic textures with light electronic accents, character-specific motifs, and softer failure sounds. Local audio fallbacks remain mandatory.
- **Cost:** Higher asset-production cost and a longer pipeline because portraits, expressions, and backgrounds require more consistent art.
- **Risk:** Inconsistent character proportions, larger files, and a slower mobile load. Mitigate with a limited sprite sheet, reusable background layers, lazy loading where supported, and an offline asset budget.

## Recommendation

Choose **Direction A for the first playable story slice**. It best preserves the existing renderer, keeps the offline/mobile package small, and leaves room for expressive busts without delaying the story. Direction B is the preferred upgrade if the project later approves a larger art budget and a dedicated asset pipeline. The recommendation does not authorize code or build work in Gate 1.
