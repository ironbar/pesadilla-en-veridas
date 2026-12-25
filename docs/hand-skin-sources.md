# Hand and forearm skin, v70

The material is registered to the existing MakeHuman hand, **not** a floating photograph. Two sides are mapped separately in rest pose from 20 skeletal landmarks, lateral phalanx samples and wrist/forearm points. Albedo, height and roughness have different sources; no photograph is advertised as a measured surface normal. There is no network dependency at runtime.

## Attribution and changes

**“Hand” by Artec Group Inc. / [Artec 3D](https://www.artec3d.com/)** · [original scan and official downloads](https://www.artec3d.com/3d-models/hand). The PLY archive contains the artist's [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/) license, [preserved here](licenses/artec-hand-CC-BY-3.0.txt). The current model page also offers the work under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original scan has 400,002 vertices, 800,000 triangles, no texture and no skeleton. **Modifications:** registered dorsal and palmar depth from the physical scan to a different rig and UV layout, removed the gross shape and cropped edges, blended signed relief over the existing surface and baked the height and tangent-space normal atlases. These derived relief/normal layers are credited to Artec and distributed under CC BY 3.0; no endorsement is implied. Artec's high-poly mesh is not shipped with the game.

The following photographs were explicitly released by their creators under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/):

| Bake input | Original photo, author, and source | Adaptation |
|---|---|---|
| `dorsal-main.jpg` | [Human hand.jpg](https://commons.wikimedia.org/wiki/File:Human_hand.jpg), **FrognerSvart** · [original image](https://upload.wikimedia.org/wikipedia/commons/d/dd/Human_hand.jpg) | Main dorsal color and distinct skin/nail areas. |
| `dorsal-forearm.jpg` | [Humans Hand.jpg](https://commons.wikimedia.org/wiki/File:Humans_Hand.jpg), **Jkkklll m** · [original image](https://upload.wikimedia.org/wikipedia/commons/1/13/Humans_Hand.jpg) | Secondary dorsal color, wrist transition, high-frequency detail from the interior of a forearm patch. |
| `palm.jpg` | [Right hand palm against wall.jpg](https://commons.wikimedia.org/wiki/File:Right_hand_palm_against_wall.jpg), **OpalYosutebito** · [original image](https://upload.wikimedia.org/wikipedia/commons/3/3a/Right_hand_palm_against_wall.jpg) | True palmar color and finger creases. |

Individual photos are from different hands and are not an identity model. Skin pixels were cropped, hand-registered, white-balanced, broadly de-lit and blended. Existing [v69 CC0 MakeHuman system assets](first-person-art.md) preserve compatible UVs and fill side walls or occluded areas; tight finger-web shadows that do not match the target hand are faded out. The arm is not a full scan: beyond the visible photographic wrist a band of measured photographic skin variation is feathered into the original forearm. The roughness and nail mask are estimates, not measured PBR channels.

## Runtime maps

* `fps-dermis.webp` is sRGB base color; neither global lighting nor posed contact shadows are added to the atlas.
* `fps-dermis-relief.webp` is **linear**: R is local signed height (nominal 128 = zero and 78/255 per mm), G roughness, B a soft keratin/nail mask. Microsurface must not be added at full strength on top of the corresponding normal map.
* `fps-hand-normal.webp` is **linear**, OpenGL (+V) tangent-space normal derived from the registered optical-scan heights and the local UV metric. Unmeasured regions are neutral; derivative artifacts at UV borders are suppressed.

All maps are 1536 × 1024. The publicly distributed data are compact offline derivatives rather than the full raw scans. The color and height proof compares the same underlying anatomy, UVs and projection; evaluating the final pose/lighting requires the in-game camera.

## Offline reconstruction

Requires Python with NumPy, SciPy and Pillow (WebP enabled).

1. Populate a local source directory with the three *original images* above under the indicated input file names.
2. Use the original **PLY** download on the [Artec 3D model page](https://www.artec3d.com/3d-models/hand). Extract `Hand.ply` from its .7z archive. Retain the accompanying license. The other Artec (“Top of hand”) scan and WRL container are **not used**.
3. Add CC0 MakeHuman [base.obj](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), [default.mhskel](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default.mhskel) and [default_weights.mhw](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default_weights.mhw).
4. Supply a separate checkout/input folder containing the three original v69 files (`fps-anatomy.bin`, `fps-dermis.webp`, `fps-dermis-relief.webp`) from [commit 60826d5](https://github.com/ironbar/pesadilla-en-veridas/tree/60826d5a1af3a2c39c2f4a3f485b9925686bf6db). The original UV numbers and seam fallbacks must not be read from a later bake.
5. Run `python tools/rebake-hand-scan.py --sources /path/to/inputs --v69 /path/to/v69 --out /path/to/output`.

Input SHA256 (for source/version identification):

```
66d3291d5285a05fbaa9137972cc80c38cb42f640cb96fd59377beea23465109  Hand.ply
8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c  base.obj
99f179bce0aa850b45d4191a1d0d234c5851f881c057439470ded3bddf729a24  default.mhskel
0f3641d651ae3d00ad6b4ccee43142edb109d3bd909d27d9e4139ef1beed8625  default_weights.mhw
7946f481d5e55a970472eeeb901a4e7ed8f3d235760580a4e1117d290393d100  dorsal-forearm.jpg
db3f4e71440bab140ce5b6db2022990474bdc1e2d2afa851f5a975bf140456f9  dorsal-main.jpg
ad46437f1c2228b6903961408674b1467342ee024b205ca3fd0941816549b741  palm.jpg
```
