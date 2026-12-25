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
