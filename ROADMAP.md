# Pesadilla en Veridas

Un juego de terror cómico para compartir con excompañeros. Lo importante es reconocer la oficina, improvisar y acabar con una anécdota que apetezca contar. Se juega en el navegador y se publica gratis en GitHub Pages.

[Abrir el juego](https://ironbar.github.io/pesadilla-en-veridas/)

[Roadmap de animaciones v71: diagnóstico, prioridades y pruebas](docs/roadmap-animaciones-v71.md)

[v77: continuidad de la postura visual del brazo, base V75](docs/postura-antebrazo-v77.md)

[v75: mangas y antebrazos de la vista principal; pulsación civil y pruebas de anatomía](docs/avatar-v75.md)

## Estado de la versión 46

- [x] Aventura con un minuto de exploración, cortes breves y apagón. Cruces de patrulla sin solapamiento en el recorrido de prueba.
- [x] Supervivencia con escopeta, tres vidas y recuperación por bajas. Se puede elegir un villano o mezclar los diez.
- [x] El Manitas golpea con la pistola de termofusible. Prueba de hacha frente a los diez personajes, incluida la detección bajo el cuello alto de María y el pañuelo del Jeque.

## Propuestas y avances de las versiones 47 a 49

- [x] **Rescate de rehenes.** Localiza a María en uno de cinco escondites y escóltala hasta el vestíbulo. Veinte Víctores, pistola con silenciador y órdenes de seguimiento y espera con E o por pantalla.
- [x] **El club de la lucha.** Circuito de nueve rivales con dos golpes, bloqueo, contraataque y público. Se puede repetir un asalto perdido.
- [x] **Apagones en Aventura.** Durante el primer minuto, hacer que la luz parpadee rápidamente, se apague un segundo, parpadee y vuelva. Mantener la tregua hasta el apagón definitivo.
- [ ] **Martillo y nuevas armas.** Probar un golpe que lance al rival por el aire. Comprobar qué ocurre al chocar con paredes, muebles y otros personajes.
- [ ] **Televisores.** Encender y apagar cada tele con el mismo control que los monitores. Al romperla debe dejar de responder.
- [ ] **Auditoría de destrucción.** Recorrer las tres plantas con hacha y escopeta. Registrar por objeto y ubicación qué sigue intacto, qué pierde el soporte y qué bloquea el paso tras romperse. Diferenciar las protecciones deliberadas de los fallos. Incluir variantes de televisores, macetas, coches y suelos.

## Decisiones acordadas

- **Tono B.** Suspense con situaciones absurdas. Que un extintor, una silla o un ruido inoportuno puedan cambiar una persecución.
- **Combate B.** Todos los villanos se pueden derrotar, pero con recursos escasos. Escabullirse debe ser viable.
- **Destrucción C.** Aspiramos a que casi todo sea destructible. Primero probaremos una habitación donde romper cosas sirva para escapar, distraer o bloquear un paso.

## Cómo trabajar

Marcar una tarea cuando se haya probado en el juego. Mantener la lista por zonas y registrar dudas concretas antes de pedir más material. Los vídeos más recientes prevalecen sobre los croquis y las fotos antiguas. Usar la [galería de Tajonar](https://www.mariamorras.com/oficinas-das-nano/) para aclarar acabados. No subir vídeos, fotogramas ni fotos de referencia. Omitir el cartel de Fourthline.

### 1. Fidelidad del edificio y revisión

- [x] Tres plantas comunicadas por escalera y ascensor.
- [x] Explorador sin enemigos, arma ni colisiones, con controles de luz y cámara.
- [x] Saltos a vistas, coordenadas, captura en PNG y enlace reproducible.
- [x] Primera comparación de las tres plantas desde el explorador con los dos recorridos y la galería de Tajonar.
- [x] Separar la luz interior de la hora exterior y conservarla en los enlaces de cámara.
- [x] Comprobar las rutas desde la entrada a 46 zonas, la escalera en ambos sentidos, el paso al salón y las patrullas.
- [ ] Revisión de Guillermo. Confirmar las proporciones, puertas y líneas de visión de las zonas corregidas.
  - [ ] Planta 0 · acceso, recepción, mampara, sala grande, despachos, aseos y pasillo.
  - [ ] Planta 1 · escaleras, distribuidor, salas este y oeste, reuniones y servidores.
  - [ ] Sótano · rellano, cocina, comedor, billar y salón de actos.
  - [ ] Sótano · confirmar garaje, almacenes y laboratorio cuando haya referencias.
  - [ ] Fachadas, coches y vistas desde las ventanas.
- [ ] Comprobar parpadeos en movimiento en el dispositivo de juego.

**Cambios de la primera revisión**

- Planta 0 · Hojas de vidrio y felpudo en el acceso, mostrador y trasera de recepción, luz de los peldaños y vista a través del núcleo de la escalera.
- Planta 1 · Distribuidor y rincón de lectura, mamparas satinadas, puestos y cableado. Las puertas junto a RR. HH. abren hacia dentro para dejar libre el paso entre las sillas y la pared.
- Sótano · Acabados del pasillo, iluminación y equipamiento de cocina, zona del billar y acceso al salón por el césped antes de girar hacia la mesa.

Las alturas, distancias y caras ocultas siguen siendo estimaciones. Si una vista no encaja, anotar el enlace y el minuto del recorrido antes de pedir otra grabación.

**Segunda revisión con capturas**

- [x] Abrir la escalera de recepción, retranquear la puerta del sótano y acortar el descansillo intermedio para ganar espacio frente a servidores. Conservar los 3,4 m entre plantas.
- [x] Girar las filas de la sala grande, los monitores y sus controles. Acercarse al cristal negro o apuntar al rotulador de la primera mesa, pulsar E o tocar el aviso y dibujar. El dibujo dura hasta recargar la página.
- [x] Reubicar la puerta del comedor antes de las dos filas, girar el billar y sus lámparas, ampliar el salón a costa del almacén 2 y dar acceso directo al atrio.
- [ ] Validar con Guillermo el tamaño del cuarto de servidores, el ancho de los pasillos y la proporción entre salón y almacén. Son estimaciones visuales.

**Uso del explorador.** WASD y arrastrar para mirar. Espacio sube, Q baja, Mayús acelera y Alt ralentiza. L cambia la luz interior, el botón de día y noche cambia el exterior, F la linterna, H oculta o muestra la interfaz y M vuelve al menú. En táctil se usan el joystick, el arrastre y las flechas de altura. La altura Y es absoluta y cada planta mide 3,4 m de suelo a suelo. El selector sitúa la cámara y FOV regula el campo de visión vertical. «Copiar vista» guarda un enlace con posición, ángulos, encuadre y luces. «Foto» descarga una captura sin interfaz con esos valores en el nombre. Para replicar el encuadre horizontal, usar la misma proporción de pantalla.

### 2. Calidad visual

Consulta el **roadmap gráfico priorizado** desde `Desarrollador → Roadmap gráfico` en el [juego](https://ironbar.github.io/pesadilla-en-veridas/). La revisión específica de la v66 (hallazgos, criterios de aceptación y esfuerzo) se mantiene en [`visual-roadmap.js`](visual-roadmap.js), fuente de los datos que muestra el juego. La lista siguiente conserva los objetivos generales de desarrollo; los detalles no se duplican aquí.

- [ ] Usar una habitación de prueba y comparar vistas idénticas con luz, oscuridad y linterna. Medir carga, memoria y fluidez en ordenador y móvil.
- [ ] Materiales PBR, texturas, normales, rugosidad, desgaste, bordes y reflejos.
- [ ] Luz indirecta precalculada para elementos fijos, oclusión ambiental, sombras de contacto, personajes y linterna.
- [ ] Luz exterior, relámpagos, emergencia y fluorescentes defectuosos.
- [ ] Mejorar sillas, equipos, plantas, electrodomésticos, extintores y objetos personales.
- [ ] Probar antialiasing, exposición, color, brillo, polvo y lluvia. Perfiles de calidad con prioridad al detalle. Extender lo que funcione.

### 3. Interacción y destrucción

- [x] Primera interacción reutilizable por puesto. Apuntar al monitor y pulsar E o el botón para alternar el fondo de Veridas o das-Nano y la pantalla apagada.
- [ ] Separar identidad, estado, material y resistencia de los objetos de su posición. Añadir interruptores, puertas, cajones y armarios.
- [ ] Agacharse, esconderse, recoger, soltar, lanzar y mover muebles.
- [ ] Prototipo en una sala de reuniones. Romper la mampara, huir por el hueco, atraer por ruido y permitir que los enemigos crucen.
- [x] v32: destrucción de mobiliario, ordenadores, estores, cristal, tabiques y boquetes limitados en suelo; actualización de colisiones, caídas y rutas.
- [x] v33: fragmentos 3D del objeto, animación física de rotura, restos persistentes y reinicio; algunos restos voluminosos obstaculizan el paso.
- [ ] Daños por componentes en ordenadores, lámparas, puertas, sillas, mesas y decoración.
- [ ] Perforación parcial de tabiques, tuberías y barricadas. Ampliar la respuesta de las rutas a los escombros. Verificar rendimiento antes de generalizar.

### 4. Sonido e inteligencia artificial

- [x] Gonzalo patrulla y persigue. El Cocinero permanece en la cocina. El Ciego deambula y golpea al azar cerca del jugador.
- [x] v32–33: saltos de villanos para alcanzar al jugador elevado, descenso al suelo y separación entre personajes con reserva de aterrizaje.
- [ ] Audio espacial, pasos según superficie, reverberación y atenuación por paredes y puertas.
- [ ] Distinguir caminar agachado, andar, abrir puertas, correr, lanzar muebles, golpear, romper cristales y activar alarmas. El Ciego investiga la fuente.
- [ ] Última posición conocida, búsquedas, distracciones, puertas y obstáculos.

### 5. Armas y supervivencia

- [x] Hacha y daño localizado.
- [ ] Empezar desarmado, puñetazos y empujones. Inventario limitado, durabilidad, resistencia y botiquines.
- [ ] Distribución variable con pistas y ubicaciones plausibles. Extintor, hacha, cuchillo, taco, martillo, barra y objetos improvisados.
- [ ] Animaciones de combate, reacciones físicas y persistencia de daños.

### 6. Primera partida completa · Escape

- [ ] Probar partidas de 15–30 minutos. Tras el apagón, edificio bloqueado, pista inicial, tres objetivos variables y salida final.
- [ ] Combinar tarjetas, electricidad, servidores, disco, emergencia y garaje. Variar inicio, enemigos, recursos, puertas y luces mediante semillas compartibles.
- [ ] Hacer viable resolverlo con sigilo, combate o improvisación. Mostrar tiempo, distancia, objetivos, enemigos, daños, destrucción y puntuación.

### 7. Rejugabilidad

- [ ] Supervivientes y rescate con seguimiento y rutas alternativas. Nuevos villanos, eventos, secretos, bromas internas y finales.
- [ ] Dificultades, logros y clasificaciones. Probar Rescate, Exterminio, Pesadilla y Sandbox.

### 8. Posible cooperativo

- [ ] Evaluar interés, coste y sincronización de físicas, enemigos y destrucción antes de elegir infraestructura.

## Puntos de control para la próxima revisión

Estas vistas son aproximaciones para repetir la comparación. Los tiempos se cuentan desde el principio de cada recorrido.

| Recorrido | Cámara del juego | Qué revisar |
|---|---|---|
| Planta 0 · 00:07 | [Recepción](https://ironbar.github.io/pesadilla-en-veridas/#vista=16.39,1.57,19.36,-0.77,-0.06,72,0,0) | Relación entre mostrador, mampara y escalera |
| Planta 0 · 00:24 | [Sala grande](https://ironbar.github.io/pesadilla-en-veridas/#vista=23.25,1.58,17.45,-0.117,-0.12,72,0,0) | Columnas, filas de mesas y estores |
| Planta 1 · 01:33 | [Puestos del oeste](https://ironbar.github.io/pesadilla-en-veridas/#vista=5.72,5.01,5.5,0.58,-0.26,55,0,0) | Separadores, sillas de malla y equipos |
| Planta 1 · prueba funcional | [Monitor](https://ironbar.github.io/pesadilla-en-veridas/#vista=3.46,4.87,4.4,0,-0.25,56,0,0) | Pulsar E dos veces. Comprobar que solo cambia ese monitor |
| Sótano · 00:18 | [Comedor](https://ironbar.github.io/pesadilla-en-veridas/#vista=26.65,-1.79,19.66,1.57,-0.07,72,0,0) | Longitud de mesas y ventanas altas |
| Sótano · 01:12 | [Salón](https://ironbar.github.io/pesadilla-en-veridas/#vista=29.36,-1.79,13.84,0,-0.116,72,0,0) | Transición entre tarima y césped, posición de sofás |
| Planta 0 · acceso | [Puertas de día](https://ironbar.github.io/pesadilla-en-veridas/#vista=17.29,1.57,19.1,3.14,-0.12,78,0,0,0) | Alternar el exterior y comparar el vidrio y la calle |
| Planta 1 · distribuidor | [Lectura](https://ironbar.github.io/pesadilla-en-veridas/#vista=17.72,5.01,16.56,2.69,-0.11,72,0,0,1) | Estantería y paso al distribuidor |
| Sótano · acceso al salón | [Atrio](https://ironbar.github.io/pesadilla-en-veridas/#vista=26.76,-1.79,15.92,-1.56,-0.1,72,0,0,1) | Vista directa al atrio y a «Just be you!» |
| Planta 0 · acceso | [Escalera abierta](https://ironbar.github.io/pesadilla-en-veridas/#vista=16.3,1.58,18.3,-0.17,-0.05,63,0,0) | Vista del segundo tramo desde el mostrador |
| Planta 0 · interacción | [Pizarra](https://ironbar.github.io/pesadilla-en-veridas/#vista=23.28,1.59,11.42,1.57,-0.04,72,0,0) | Escribir, deshacer y volver a mirar la pared |
| Planta 1 · último tramo | [Servidores](https://ironbar.github.io/pesadilla-en-veridas/#vista=20.56,4.52,9.28,3.14,-0.085,72,0,0) | Puerta de frente y salida lateral |
| Sótano · comedor | [Entrada](https://ironbar.github.io/pesadilla-en-veridas/#vista=17.12,-1.79,16.67,-2.61,-0.19,72,0,0) | Mesas continuas a la izquierda |
| Sótano · billar | [Billar](https://ironbar.github.io/pesadilla-en-veridas/#vista=28.61,-1.76,19.94,-1.52,-0.177,72,0,0) | Vista transversal y pasos laterales |

## V73 · Presentación visual de exploración

- [x] Composición neutral con anatomía conectada y manga con volumen: nueva opción Avatar del Explorador.
- [x] Dos encuadres de inspección seleccionables, encuadre propio horizontal/vertical y luz adaptada al entorno de exploración.
- [ ] Integración visual de otras vistas: las pruebas en esta iteración no alcanzaron la lectura anatómica requerida; no se sustituyeron las superficies originales de esas vistas.

[Alcance y atribuciones del estudio](docs/exploration-avatar-v73.md).

## V74 · Cuerpo de exploración y sombreado compartido

- [x] Reposo parcial con manos asimétricas bajas y brazos unidos a la prenda: la presentación depende de dónde mira el Explorador, no de una mano flotante ante la cámara.
- [x] Cambio visual breve entre las inspecciones y el descanso; movimiento sutil de las manos al desplazarse, respetando el ajuste de movimiento reducido.
- [x] Lectura del campo de luz del edificio para el avatar y corrección de sombreado de piel y tejido de las superficies ya existentes.
- [ ] Mejora integral de las poses de los demás modos: la v74 conserva sus posiciones, siluetas y transformaciones previas. El nuevo reposo parcial no es un cuerpo completo ni demuestra fotorrealismo del juego entero.

[Alcance, pruebas y autoría v74](docs/avatar-v74.md).
