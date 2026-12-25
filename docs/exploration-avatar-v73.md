# V73 · Avatar visual de exploración

Propuesta independiente y reutilizable de composición de primer plano en Explorador. Disponible desde su botón **Avatar**, apagada al entrar y al salir. Dos composiciones voluntarias de inspección para observar la anatomía en el propio edificio. No es una simulación de contacto ni añade objetos a la escena del edificio.

- El antebrazo y los cinco dedos conservan una sola malla HM08 continua y el atlas UV existente de 7.844 vértices/14.672 triángulos. La manga real, separada de la piel, tiene dobladillo plegado y volumen sobre el antebrazo; dobla junto al eje del brazo.
- Se colocan las dos manos y la esfera decorativa como una composición, no como bultos sobre una figura existente. La capa usa su propia escena y cámara local (56°). La escala y el encuadre se interpolan entre cuatro proporciones de pantalla.
- La iluminación solo lee el estado visual real del Explorador (planta, día/noche, linterna y luminarias); ni modificar postura ni ocultar la capa mueve el mundo.
- El paquete es perezoso: solo se solicita al activar Avatar. Reutiliza texturas fotográficas y entorno ya presentes. La opción de foto exporta lo que se está mostrando, sin cromos de interfaz. En móvil vertical conviene cerrar Ajustes o usar Vista limpia para apreciar la parte baja del avatar.

**Límite importante:** los estudios de pose del juego principal se descartaron por oclusión o separación entre manos y geometría original. No se modifica la postura de esos modos, su cámara, los objetos existentes, las animaciones de ataque, personajes, sonido, entradas ni reglas. Esta entrega es una mejora neutral de Explorador, no una afirmación de realismo fotográfico de todas las vistas.

## Fuentes y reconstrucción del arte

- [Atribución HM08 y texturas CC0](first-person-art.md).
- [Color fotográfico, relieve y normales derivadas de «Hand» de Artec 3D, CC BY 3.0](hand-skin-sources.md). [Texto de la licencia](licenses/artec-hand-CC-BY-3.0.txt).
- Los ficheros de `assets/exploration-avatar/` son derivados de esas mismas fuentes, con nuevos gestos, articulaciones dependientes entre falanges, volumen del dorso y continuidad de muñeca. No se solicitan imágenes externas en tiempo de ejecución.

Los binarios del estudio tienen 7.844×3 float32 LE de posiciones (m), 7.844 uint8 de oclusión, y codo vec3 float32 LE. Eje X hacia dedos, Y radial, Z dorsal, origen en muñeca. La esfera es un objeto neutro de galería con su centro geométrico y radio definidos por el propio estudio. Las UV/índices compartidas son el layout exacto de v72. La manga se genera por secciones de la superficie y se deforma junto a ella en la transición corta de muñeca.

Con NumPy/SciPy y los tres archivos originales CC0 `base.obj`, `default.mhskel`, `default_weights.mhw` (fuentes en créditos arriba):

```sh
python tools/exploration-avatar/bake-idle.py --repo . --source "$HM08" --out /tmp/estudio
python tools/exploration-avatar/bake-neutral-v73.py --repo . --source "$HM08" --out /tmp/estudio
python tools/exploration-avatar/pad-contact.py /tmp/estudio sphere73
node tests/exploration-avatar.cjs
```

Los scripts reconstruyen archivos del estudio en una carpeta de salida separada. No sustituir `fps-anatomy.bin` ni otros activos de las vistas antiguas. Los encuadres de `frames.json` son artísticos y usan únicamente coordenadas locales de esta nueva cámara. Son dos composiciones estáticas seleccionables, no nuevas animaciones corporales. El campo microscópico de reposo no se aplica para no forzar repeticiones del render del edificio cuando el Explorador está parado.
