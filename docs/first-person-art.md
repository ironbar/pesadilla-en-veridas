# First-person visual assets

These are local derivatives, not a dependency on an external CDN. None of these assets provides game rules or audio.

| File | Source and local changes |
| --- | --- |
| `fps-anatomy.bin` | [MakeHuman HM08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) with the [default skeleton and weights](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/rigs). Cropped to one hand and forearm; six posed variations reuse its connected topology with one offline smoothing subdivision. Left-side variants are mirrored and have reversed winding. Quantized vertex positions use 0.1 mm resolution. |
|  `fps-dermis.webp` and `fps-dermis-relief.webp` | `young_lightskinned_male_diffuse.png`, from [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), [CC0 system archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip). Only the UV islands used by the hand and forearm are included, with color padding for mipmaps. Fine luminance variations on these UVs also supply subtle relief in red; green carries roughness variation across skin and the nail beds. |
| `fps-studio.f16` | [Studio Small 03](https://polyhaven.com/a/studio_small_03), HDR capture by Greg Zaal. Downsampled in linear light, peak-limited, 256 × 128 RGBA half-float. Used only for roughness-filtered reflections in the three view-model scenes, not rendered as a background. |
| `fps-oak.webp` | [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), cropped diffuse photograph. Grain and varnish tint are independent. |
| `fps-metal-finish.webp` | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02), downsampled and remapped roughness only. |
| `fps-weave.webp` | [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03), downsampled monochrome textile from the diffuse map. |

The supplied MakeHuman mesh, skeleton, weights and system material were dedicated to the public domain/CC0, including in the files' own headers (Data Collection AB, Joel Palmius and Jonas Hauquier, 2020–2021). Poly Haven [releases assets under CC0](https://polyhaven.com/license). [CC0 1.0 terms](https://creativecommons.org/publicdomain/zero/1.0/).

## v70 · Hand and arm artwork

The new poses still use the connected HM08 cage, not primitive fingers. The cage and joint pivots are sculpted together, including the arch across the knuckles, thenar pad and cupping on the little-finger side. Per-finger transforms use dual-quaternion skinning to preserve volume. The left supporting hand has its own orientation. A small, separately baked finger/web corrective (`fps-hand-settle.bin`) settles after an equip/pose transition and varies slightly while walking. The distal pads stay planted. There are no new input bindings or game-rule changes.

A separate fabric mesh, fitted to sampled sections of each forearm, provides a rolled edge, an actual inside return and an overlapping sleeve. Forearm rotation is distributed over its length; exposed skin is no longer stretched as far as 2.25×. [Registered photographic skin and scan-derived material credits](hand-skin-sources.md) supersede the legacy **texture** rows above.

### Rebuild

With the three MakeHuman files listed in the tool help, NumPy and SciPy installed:

```sh
python tools/rebake-fps-anatomy.py SOURCE_DIRECTORY --reference fps-anatomy.bin --out OUTPUT_DIRECTORY
python tests/fps-assets.py
node tests/fps-rig.cjs
```

The previous or current binary supplies the established face-varying UV layout; it does not supply the new shapes. This writes the anatomy and signed XYZ corrective binaries, not the skin photographs. The latter have their own registration pipeline in the credits. The tests verify six surfaces, asset layout, bounds, limiting stretch, motion field, cuff geometry, normal maps and the day/night light interface. They do not measure photographic fidelity or real handset performance.

[Articulación, límites y reproducción del correctivo de silueta v72](hand-silhouettes.md).
