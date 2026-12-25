# V77 · Postura visual de muñeca y antebrazo

## Qué cambia respecto a V75

La revisión V76 de patronaje no respondía al defecto principal. En un banco con sólo la figura desnuda, la capa visual V75 mostraba un quiebro del eje del antebrazo cerca de la muñeca. El modelo gráfico intentaba prolongarse hacia un punto proximal de composición incluso cuando eso exigía curvar mucho la unión. El problema se veía también sin ropa.

La nueva revisión parte directamente de V75. Se evalúa un eje proximal puramente gráfico más compatible con la línea anatómica de la mano. No se modifican las posiciones u orientaciones de la mano, las falanges, sus anclajes externos, los recursos de piel, ni el patronaje de la manga para disimular el defecto. El cambio es una nueva dirección del propio antebrazo, común a las superficies de avatar principal.

El ajuste no utiliza objetos, dimensiones de objetos ni poses específicas de manejo. No cambia la cámara, la mecánica, los objetos, las entradas, las interacciones, los personajes ni los estados del juego. Tampoco es otra modalidad de Explorador.

## Cambio implementado

El giro solicitado al cuerpo visual del antebrazo pasa por una única saturación suave de cuaterniones antes de aplicarse al campo de deformación gráfico que existía en V75. La dirección del antebrazo se acerca a su eje anatómico nominal y mantiene una transición continua de primera y segunda derivada. Se ensayaron alternativas más rígidas y más flexionadas: la completamente recta desplazaba algunos brazos visualmente al otro lado; el ajuste intermedio elegido conserva la conexión de su manga con el borde de la imagen. Se conserva el resto de la deformación, las longitudes del modelo, el anclaje y los movimientos que ya tenía el juego. No se calcula ninguna referencia por objeto.

## Cómo se evalúa

Se compara con la V75 publicada en fondos neutros sin objetos, a la misma escala, iluminación y cámara: brazo aislado sin ropa y la misma geometría vestida. No se reproduce ninguna fotografía privada del usuario ni se transfieren medidas de objetos. La comparación busca la continuidad del eje anatómico, una salida del miembro por el borde de la imagen y la invariancia de la mano. Las vistas donde la muñeca queda fuera de campo no constituyen una prueba de calidad de su postura.

### Resultados de prueba

- Comparación anatómica sin ropa: desaparece la falsa C pronunciada de la vista problemática; en otras vistas el cambio es menor. Al añadir exactamente la manga de V75 se mantiene la diferencia de postura. Se comprobaron 432×768, 390×844, 740×360 y 1280×720. Todas las figuras vestidas con antebrazo visible salen por un borde, sin extremo flotante. En cinco bandas visibles de la mano distal se conservan los mismos píxeles.
- En la GPU, 6 superficies aisladas ×26 transformaciones genéricas: los vértices etiquetados como mano son bit-idénticos a V75. La discontinuidad longitudinal máxima del tubo de prueba baja de 9,91° a 0,627°; no hay inversiones en ese ensayo. No se detectan cruces de piel visible de antebrazo a partir de 45 mm con la cara exterior de la tela (antes, 34 pares de triángulos en 5 configuraciones genéricas). Éstas son pruebas discretas, no una garantía de ausencia de cruces.
- El giro visual se probó en 4.097 muestras del campo numérico: cuaterniones unitarios, identidad en reposo, monotonicidad y transición sin salto de derivada; `node tests/forearm-art-turn.cjs`. Continúan pasando las pruebas anteriores de superficie, luz y gesto cotidiano.
- No se evalúan técnicas de agarre ni posiciones relativas de la mano y objetos, y no se afirma fotorrealismo global.

[Fuentes de geometría y atribuciones](first-person-art.md) · [Piel y materiales](hand-skin-sources.md) · [Revisión V75](avatar-v75.md).
