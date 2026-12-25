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

## Rebuilding and validation

With the four original files (listed by the tool's help) in one directory and NumPy, SciPy and Pillow installed, run `python tools/rebake-fps-anatomy.py SOURCE_DIRECTORY --out OUTPUT_DIRECTORY`. This reconstructs the six-pose binary and the cropped skin atlas locally. Run `python tests/fps-assets.py` from the checkout to validate buffer layout, topology/index bounds, skin and occlusion ranges, HDR and texture file headers.
