# V74 · Presentación corporal del Explorador y sombreado humano compartido

## Qué se ha cambiado

La opción **Avatar** de v73 conserva las dos inspecciones deliberadas de la esfera de madera. **Ajustes → Encuadre → Descanso (mirar abajo)** incorpora dos manos relajadas a distinta altura y mangas continuas hasta un torso parcial de tela. Su origen está en los ojos, sus medidas son corporales y su cámara de dibujo reproduce el FOV del Explorador solo en este estado; mirar abajo revela el cuerpo y mirar al horizonte lo deja fuera de campo. No se mueve la cámara real del edificio. No es un modelo de cuerpo entero (no tiene piernas) y no sustituye las poses de otras vistas.

- Transición visual limitada entre presentaciones, sin repetición permanente del render cuando el Explorador está parado. El cambio usa el ajuste de movimiento reducido. El balanceo de reposo y las pequeñas variaciones de los dedos se derivan únicamente del desplazamiento ya observado en la vista neutral. La foto estabiliza el encuadre seleccionado.
- Irradiancia de la sala: el renderizador de avatar consulta de solo lectura el volumen de luz existente del edificio (interpolación trilineal). En Explorador orienta sus luces en los ejes de la vista, ajusta la intensidad y el tono a la iluminación local y evita luz diurna residual en la noche.
- Las superficies de piel y manga ya existentes tienen una corrección genérica de sombreado por la misma muestra de luz. Sólo las superficies anotadas del avatar reciben esos uniformes durante el render; ni los demás materiales del objeto ni la cámara ni el edificio se alteran. Sin muestra válida, se mantiene la iluminación de referencia. Se calcula además la normal real de la superficie curva del antebrazo mediante derivadas de su mapa de posición; la posición de cada vértice, pose, índice, UV y transformaciones de los modelos existentes se conservan. Se reducen el alias de microrrelieve y los brillos demasiado duros de la tela con reflejo textil suave.

**Límite:** este refinamiento de sombreado no cambia las poses del resto del juego. No se modifican entradas, objetos de las vistas antiguas, estados de juego, colisiones, trayectoria, animaciones de ataque, sonido ni personajes. La anatomía se evalúa en el Explorador real y en bancos neutros sin objetos funcionales; el aspecto corporal parcial no equivale a un avatar fotorrealista completo.

## Autoría y reproducción

Las mallas tienen los mismos índices/UV del atlas HM08: 7.844 vértices y 14.672 triángulos. Formato binario local a muñeca: 7.844×3 float32 LE de posiciones (metros), 7.844 uint8 de oclusión, codo vec3 float32 LE. Eje X hacia dedos, Y radial, Z dorsal. `frames.json` guarda el marco de cuerpo relativo al ojo (X derecha, Y arriba, Z negativo delante); la mano izquierda refleja el conjunto completo. La geometría `torso74.json` es un volumen original de tela de 834 vértices/1.584 triángulos que tapa el extremo proximal de las mangas. Los morfos interpolan geometría de dos gestos neutros de la misma mano, no son animaciones de acciones.

[Créditos MakeHuman HM08 y Poly Haven (CC0)](first-person-art.md); [créditos de fotografías y de «Hand» de Artec 3D (CC BY 3.0)](hand-skin-sources.md); [licencia atribuida](licenses/artec-hand-CC-BY-3.0.txt). Se reutilizan las mismas fuentes; ninguna nueva imagen externa.

Con NumPy/SciPy y los tres archivos originales CC0 de MakeHuman (`base.obj`, `default.mhskel`, `default_weights.mhw`):

```sh
mkdir -p /tmp/estudio74
python tools/exploration-avatar/bake-hang74.py --repo . --source "$HM08" --out /tmp/estudio74
node tools/exploration-avatar/dump-torso.cjs . /tmp/estudio74
python tools/exploration-avatar/check-transitions.py . /tmp/estudio74
node tests/exploration-avatar.cjs
node tests/avatar-photometry.cjs
node tests/human-skin.cjs
node tests/fps-rig.cjs
```

La comprobación de transiciones clasifica cruces entre dedos distintos en 27 muestras, no certifica todas las posibles colisiones de una superficie. En las vistas antiguas el mapa de posiciones permanece idéntico; los bancos con marcos vacíos comparan máscaras de silueta y matrices, y muestran únicamente refinamientos de material/luz. La comprobación de cuerpo mira el propio torso desde el ojo para que el anillo proximal de cada manga no quede abierto. Las capturas del Explorador usan la descarga de foto original, no imágenes generadas.
