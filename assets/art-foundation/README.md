# Art foundation: Warrior direction poses

This folder contains the Sword and Axe Warrior assets extracted from the supplied standalone Hollow Crypt art prototype. The renderer is at the repository root in art-renderer.js.

## Provenance

The two WebP payloads were decoded directly from the prototype's const ART entries named sword and axe. Their bytes are unchanged. The source prototype was supplied for this project; additional upstream creation metadata is not recorded in that file.

Pinned source used for extraction: prototype-source-head.html.

Source SHA-256: 3080a4af57cf7f141d3bf5009a4e21640e9421224d832c78e8566cbece30a455

| File | Source key | Dimensions | Bytes | SHA-256 |
|---|---|---|---:|---|
| warrior-sword.webp | sword | 1774 × 887 | 170,332 | 95289389e1844b2efd37e29c7bac86a66178db12cefb59c2a872f029aadcf43a |
| warrior-axe.webp | axe | 1774 × 887 | 189,520 | 7c29e80ffa7216c1e0e87a7ad14158f801a2f3089cf7d232e1eddf79df77a287 |

Both images were visually inspected before direction mapping and foot anchors were selected. Each atlas has four columns and two rows, with eight poses in this order:

| Frame | Direction | Facing angle in the existing world |
|---:|---|---|
| 0 | South | π/2 |
| 1 | Southwest | 3π/4 |
| 2 | West | π |
| 3 | Northwest | −3π/4 |
| 4 | North | −π/2 |
| 5 | Northeast | −π/4 |
| 6 | East | 0 |
| 7 | Southeast | π/4 |

Angles use the existing screen/world axes: positive x to the right, positive y downward. The renderer does not change the world's projection or camera.

## What these images contain

These are **directional pose atlases**. Each direction contains one standing pose. They are not complete walking, guarding, or attack animation sets.

Movement uses a small procedural bob of the whole pose. Attack progress adds a subtle lean around the foot pivot; the existing game's attack effects remain responsible for its combat presentation. Guard adds a small opposing lean, and invulnerability can fade the pose. These effects do not add animation frames or simulate weapon contact.

Only Warrior with Sword or Axe is supported. Other classes, Mace, other weapon types, unknown values, and a missing weapon return false from the renderer so the caller can use the classic sprite. The game adapter may deliberately map an unequipped Warrior to the class's default Sword before calling the module.

Armor appearance, shields, character customization, separate limb animation, other classes, and other weapons are future asset work. The source artwork includes minor per-pose proportions and some baked shading. The renderer supplies a small ground shadow and preserves the asset's pixels.

## Offline frame bounds and foot anchors

The manifest is embedded once in art-renderer.js and exposed as HollowCryptArt.manifest. There is no runtime alpha scan or extra manifest request.

The measurements were calculated offline with Pillow from the unchanged WebP pixels:

1. Divide the atlas into its 4 × 2 cells using integer boundaries: floor(column × width / 4), floor(row × height / 2), and the corresponding next boundaries.
2. Within each cell, find the bounds of pixels with alpha greater than 90.
3. Add two source pixels of padding around those bounds, clipped to the original cell. These padded bounds become sx, sy, sw, and sh.
4. Inspect the lowest max(18, round(alpha-height × 0.09)) source-pixel band. The midpoint between its first and last occupied x positions supplies the foot center.
5. Set footY to the bottom of the alpha bounds relative to the padded source rectangle. footX is the measured foot center relative to that rectangle.
6. Record bodyHeight as the unpadded alpha height. The renderer scales this height to 46 logical pixels.

The lower band contains the boots/ground contact rather than the full-width weapon silhouette. This avoids shifting the body sideways when changing directions or switching between the two source atlases.

At rest, the renderer places that foot anchor exactly at the caller's x,y. The body extends upward. Rotation is around this contact point. Movement bob lifts the visual pose by at most 0.8 logical pixels while its shadow remains at the contact point; collision and actor coordinates remain unchanged.

Frame fields:

| Field | Meaning |
|---|---|
| direction | One of S, SW, W, NW, N, NE, E, SE. |
| sx, sy, sw, sh | Source rectangle in atlas pixels, including two-pixel padding. |
| footX, footY | Contact anchor relative to the source rectangle. |
| bodyHeight | Unpadded alpha height used for consistent displayed height. |

The source rectangle is drawn at scale = manifest.logicalHeight / frame.bodyHeight, with destination origin −footX × scale, −footY × scale. Canvas translation supplies the caller's world position.

## Module interface

The browser global is globalThis.HollowCryptArt, which is window.HollowCryptArt in a browser. CommonJS receives the same API through require.

~~~js
const art = window.HollowCryptArt;
const loading = art.load();
await loading;

const drawn = art.drawHero(ctx, {
  x: hero.x,
  y: hero.y,
  cls: 'Warrior',
  weapon: 'Sword',
  facing: hero.dir,
  moving: true,
  time: presentationTimeSeconds,
  attack: 0,            // normalized 0..1 attack presentation progress; 0 is idle
  guard: false,
  invulnerable: false
});
if (!drawn) {
  // Call the existing classic renderer.
}
~~~

- load(options) starts at most one load attempt per module instance. All later calls return the same Promise.
- The preload getter returns that Promise and starts default loading if necessary.
- ready is a boolean getter.
- status() returns a fresh object with state, ready, loaded, total, and errors. State is idle, loading, ready, or error; total is two.
- manifest is deeply frozen.
- directionForFacing(radians) returns the frame index. Invalid angles use South as a presentation default.
- drawHero(ctx, actor) returns true only if it drew a supported loaded pose. It returns false for unsupported input, incomplete loading, asset failure, or a canvas drawing exception.

For tests or an alternate asset host, load accepts an imageFactory, baseUrl, and timeoutMs. imageFactory creates an Image-compatible object. baseUrl is the directory prefix before the manifest's relative asset paths. The first call selects these options; later calls use the same attempt.

The default base is the external renderer script's directory when document.currentScript is available, otherwise the document-relative asset path. Each image must load at the dimensions recorded in the manifest. The normal timeout is 15 seconds; an explicitly supplied finite timeout is constrained to 1–60,000 milliseconds.

Load errors resolve the shared Promise with an error status. They do not create an unhandled rejection or a partially selected art mode. Both images must be ready before either is rendered. A failed attempt keeps classic rendering available for that module instance; a page reload creates a fresh attempt.

## Rendering boundaries and performance

The module reads no game saves, writes no game state, and consumes no gameplay random numbers. It does not move actors, choose attacks, alter damage, change collision, or change the camera. All visual timing comes from the caller.

Canvas state is enclosed in save/restore, including the error path. At most one source-image draw and one small shadow are used for a hero pose. Image smoothing is disabled within that saved context.

The compressed assets total 359,852 bytes. Two decoded 1774 × 887 RGBA images represent approximately 12 MiB before browser-specific overhead. This foundation preserves the imported files; repacking or reducing their resolution would be a separate asset-production step.

The small procedural presentation demonstrates directional integration while a complete animation pipeline is still to be built. It should be assessed at actual phone size alongside the existing enemies, attack telegraphs, lighting, and camera.
