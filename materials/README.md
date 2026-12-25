# Office surface scans

The following scan sets are from **Poly Haven**. All source textures are released under [CC0](https://polyhaven.com/license). The game serves local derivatives; it does not query any texture service at runtime.

| Local stem | Scan |
| --- | --- |
| stone | [Floor Tiles 08](https://polyhaven.com/a/floor_tiles_08) |
| maple | [White Maple Veneer](https://polyhaven.com/a/white_maple_veneer) |
| paint | [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) |
| carpet | [Dirty Carpet](https://polyhaven.com/a/dirty_carpet) |
| concrete | [Brushed Concrete 03](https://polyhaven.com/a/brushed_concrete_03) |

Each `*-color.webp` is the diffuse scan divided by its channel medians, with neutral encoded at 0.5. This keeps local colour variation while retaining the site's authored palette. In `*-surface.webp`, R/G store OpenGL normal X/Y and B stores the original roughness. The shader uses mipmaps and anisotropic filtering for oblique views. Stone and maple are 1,024², the rest 512².
