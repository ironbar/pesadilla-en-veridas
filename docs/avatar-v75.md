# V75 · Brazos, mangas y un gesto de recepción

## Dónde verlo

En Aventura, nada más aparecer en el vestíbulo, pulsa **F** o el botón **Linterna**. La luz cambia inmediatamente. Dos manos desarmadas aparecen brevemente: el antebrazo izquierdo presenta una pulsera y el índice derecho llega al botón, lo toca y se retira. Después vuelve la vista habitual. La presentación únicamente se activa a menos de 2,1 m del punto de entrada, durante el minuto previo al apagón y con movimiento reducido desactivado; no cambia ninguna otra interacción. Ningún objeto equipado interviene en la pulsación.

En las seis mallas de mano y manga del avatar principal, un puño tubular de punto sigue el contorno del antebrazo hasta más cerca de la muñeca. El borde tiene espesor y vuelve hacia dentro. Hay tres pliegues oblicuos y una costura longitudinal. La posición de los dedos no se ha recalculado para agarrar objetos, y la ropa no resulta igual de visible en todos los encuadres. No se han modificado los objetos, el comportamiento de personajes, el daño, las entradas, los sonidos ni la cámara de mundo.

La transición entre la muñeca y el eje del antebrazo ahora es una curva corta y continua: conserva los dos extremos y no arquea toda la manga como un tubo flexible. En flexiones pronunciadas se mezcla de nuevo con la deformación anterior para proteger la costura. Al comparar cuatro encuadres con sólo la figura, dos se leen mejor; en uno es discreto y en otro no se aprecia diferencia. No cambia la inclinación de las falanges.

## Corrección superficial de dedos

En cinco de las seis mallas de mano aisladas se ha ajustado la superficie de piel localmente. La sexta no necesitaba esta corrección. La prueba geométrica pasa de 1.548 a 735 pares de triángulos de dedos distintos con intersección. Se cuentan pares de caras, no defectos visibles distintos. Las superficies se movieron como máximo 2,76 mm, sin introducir triángulos invertidos ni degenerados en la comparación. Permanecen cruces y se conservan las poses de los objetos: esto es un arreglo de malla, no una nueva forma de empuñar.

Se suaviza por separado la iluminación entre el pulgar y la palma. Una tabla de normales y oclusión precalculada conserva la almohadilla sin que el pliegue parezca un corte triangular; si falta el archivo, se conserva el sombreado anterior. No añade trabajo por fotograma. El dorso y las posiciones no se modifican por este sombreado. Para reproducir la superficie: `python tools/bake-hand-surface-v75.py --base /ruta/al/checkout-v74 --out fps-anatomy.bin` (NumPy, SciPy y VTK); a continuación, `python tools/bake-palm-web-lighting-v75.py --atlas fps-anatomy.bin --rest assets/exploration-avatar/hang74.bin --out fps-palm-web.bin`.

## Autoría y pruebas

Las posturas del gesto son tres mallas originales con 7.844 vértices y 14.672 triángulos, morfos relativos sobre la topología HM08 y los mismos índices y UV que el avatar neutral de v74. Se reutilizan la textura fotográfica, el relieve, el entorno y la irradiancia ya presentes. La mano izquierda descansa en la forma neutra de v74. La correa está ajustada a su superficie, con un botón independiente. No hay recursos externos nuevos ni solicitudes a servicios de terceros.

[Fuentes de la geometría, firma y materiales](first-person-art.md) · [Atribución de piel, fotografías y detalle Artec](hand-skin-sources.md). Para volver a hornear el gesto con Python, NumPy, SciPy y las tres fuentes CC0 de MakeHuman:

```sh
mkdir -p /tmp/gesto75
python tools/office-touch/bake-tap75.py --repo . --source "$HM08" --out /tmp/gesto75
python tools/office-touch/check-tap75.py . /tmp/gesto75
python tools/check-hand-overlaps.py --atlas fps-anatomy.bin --check-approved
python tools/office-touch/bake-wristband.py assets/exploration-avatar/hang74.bin assets/exploration-avatar/neutral-layout.bin /tmp/gesto75/bracelet75.json
OPENBLAS_NUM_THREADS=1 python tools/office-touch/check-contact75.py .
node tests/office-touch.cjs
node tools/office-touch/check-cuff.cjs .
node tests/fps-rig.cjs
node tests/exploration-avatar.cjs
node tests/human-skin.cjs
node tests/avatar-photometry.cjs
```

La prueba de interpolación de dedos muestrea 27 estados, no certifica todas las posibles intersecciones. En el estudio de la pulsación a dos manos, 14 muestras no presentaron cruces entre los triángulos visibles de ambas pieles ni entre la mano derecha y la correa. El control de vestuario muestrea el borde de la malla, no toda combinación de estados. Las pruebas unitarias cubren tres formatos de pantalla, el retorno a la presentación anterior y el ajuste de movimiento reducido. No se ha evaluado técnica de uso de armas. Esta revisión artística no afirma fotorrealismo global ni sustituye las poses específicas de los objetos.
