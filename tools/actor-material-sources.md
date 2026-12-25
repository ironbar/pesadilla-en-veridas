# Character material source record

The grayscale albedo and tangent-space normal pairs in `assets/actors/` are derivative swatches of this game's previously published, checked-in material maps. No reference photograph or external model was fetched. The existing face/albedo UVs remain the originals.

| Surface | Source in this repository |
| --- | --- |
| Jersey and sleeves | Gonzalo's baked knit torso and sleeve, entries 5 and 10 of `gonzalo-maps.json` |
| Trousers | Existing trouser map, entry 9 of the same bundle |
| Skin and hair | Existing neck and hair-cap material, entries 4 and 3 of the same bundle |
| Leather | `victor-sleeve.webp` |

`python tools/bake-actor-surfaces.py` reproduces the crops, normalisation and normal encoding with Pillow and NumPy. Crops and parameters are explicit in the script. These materials are for this game, not a separately licensed texture pack.

## Anatomical shell

The low-poly, continuous head/neck (not an individual person's scan) is a deliberately cropped derivative of the MakeHuman core **hm08** neutral body. Author/copyright notices in the source identify Data Collection AB, Joel Palmius and Jonas Hauquier, 2020. MakeHuman expressly dedicates the base mesh under **CC0 1.0 Universal**. Only face, ears and upper neck are retained, plus a small collar insertion; no other human or helper geometry is shipped. The photographer's frontal UVs from this game's existing characters are reprojected in the renderer; there is no new external likeness.

- [Pinned neutral source OBJ](https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj)
- [Project license, section C: bundled assets](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md)
- [CC0 legal text](https://creativecommons.org/publicdomain/zero/1.0/legalcode)

To regenerate: download the pinned OBJ and run `python tools/prepare-anatomical-bust.py /path/to/base.obj` from repository root.

## Hands and forearms (v70)

The eleven characters' visible hand surfaces use the same pinned **MakeHuman HM08 CC0** neutral body as the head shell. The original skeleton and authored skinning weights are from that project's `data/rigs/default.mhskel` and `default_weights.mhw`. The two UV islands are in the same layout as the game's first-person hand and reuse its skin maps at runtime; no private images or additional likenesses are used. The chef's work gloves and Club padded gloves instead have their own non-skin finish.

`assets/actors/hand-poses.js` contains one shared index buffer, UVs and ten offline joint-weighted poses (3 neutral/expressive, 7 carrying). Each full hand/forearm has 3,668 triangles; long sleeves omit the hidden forearm triangles. Fine fingertip topology, nail beds and interdigital webs come from the connected surface, not overlapping tubes. The open upper forearm always ends *inside* a sleeve. Left hands mirror the model with reversed winding and corrected normals. Only artists' meshes and shader transforms change. Original prop anchors, invisible hit proxies and gameplay animation remain in place.

To regenerate: `python3 tools/bake-actor-hands.py DIRECTORY_WITH_THE_THREE_CC0_SOURCE_FILES`. The small `tools/actor-hand-uv.npz` pins the atlas correspondence independently of any later first-person mesh changes. The renderer does not require Python or a network asset provider.
