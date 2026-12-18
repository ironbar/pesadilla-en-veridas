# Pesadilla en Veridas

Un juego de terror cómico para compartir con excompañeros. Lo importante es reconocer la oficina, improvisar y acabar con una anécdota que apetezca contar. Se juega en el navegador y se publica gratis en GitHub Pages.

[Abrir el juego](https://ironbar.github.io/pesadilla-en-veridas/)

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
- [ ] Repetir los recorridos y validar proporciones, puertas, ventanas, mobiliario y líneas de visión por zona.
  - [ ] Planta 0 · acceso, recepción, mampara, sala grande, despachos, aseos y pasillo.
  - [ ] Planta 1 · escaleras, distribuidor, salas este y oeste, reuniones y servidores.
  - [ ] Sótano · rellano, cocina, comedor, billar y salón de actos.
  - [ ] Sótano · confirmar garaje, almacenes y laboratorio cuando haya referencias.
  - [ ] Fachadas, coches y vistas desde las ventanas.
- [ ] Volver a recorrer a pie para verificar colisiones, rutas de enemigos y parpadeos. Revisión de Guillermo.

**Uso del explorador.** WASD y arrastrar para mirar. Espacio sube, Q baja, Mayús acelera y Alt ralentiza. L cambia la luz, F la linterna, H oculta o muestra la interfaz y M vuelve al menú. En táctil se usan el joystick, el arrastre y las flechas de altura. La altura Y es absoluta y cada planta mide 3,4 m de suelo a suelo. El selector sitúa la cámara y FOV regula el campo de visión vertical. «Copiar vista» guarda un enlace con posición, ángulos, encuadre y luces. «Foto» descarga una captura sin interfaz con esos valores en el nombre. Para replicar el encuadre horizontal, usar la misma proporción de pantalla.

### 2. Calidad visual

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
- [ ] Daños por componentes en ordenadores, lámparas, puertas, sillas, mesas y decoración.
- [ ] Tabiques perforables, tuberías, barricadas, escombros persistentes y rutas dinámicas. Verificar rendimiento antes de generalizar.

### 4. Sonido e inteligencia artificial

- [x] Gonzalo patrulla y persigue. El Cocinero permanece en la cocina. El Ciego deambula y golpea al azar cerca del jugador.
- [ ] Audio espacial, pasos según superficie, reverberación y atenuación por paredes y puertas.
- [ ] Distinguir caminar agachado, andar, abrir puertas, correr, lanzar muebles, golpear, romper cristales y activar alarmas. El Ciego investiga la fuente.
- [ ] Última posición conocida, búsquedas, distracciones, puertas y obstáculos.

### 5. Armas y supervivencia

- [x] Hacha y daño localizado.
- [ ] Empezar desarmado, puñetazos y empujones. Inventario limitado, durabilidad, resistencia y botiquines.
- [ ] Distribución variable con pistas y ubicaciones plausibles. Extintor, hacha, cuchillo, taco, martillo, barra y objetos improvisados.
- [ ] Animaciones de combate, reacciones físicas y persistencia de daños.

### 6. Primera partida completa · Escape

- [ ] Probar partidas de 15–30 minutos. Apagón, edificio bloqueado, pista inicial, tres objetivos variables y salida final.
- [ ] Combinar tarjetas, electricidad, servidores, disco, emergencia y garaje. Variar inicio, enemigos, recursos, puertas y luces mediante semillas compartibles.
- [ ] Hacer viable resolverlo con sigilo, combate o improvisación. Mostrar tiempo, distancia, objetivos, enemigos, daños, destrucción y puntuación.

### 7. Rejugabilidad

- [ ] Supervivientes y rescate con seguimiento y rutas alternativas. Nuevos villanos, eventos, secretos, bromas internas y finales.
- [ ] Dificultades, logros y clasificaciones. Probar Rescate, Supervivencia, Exterminio, Pesadilla y Sandbox.

### 8. Posible cooperativo

- [ ] Evaluar interés, coste y sincronización de físicas, enemigos y destrucción antes de elegir infraestructura.

## Puntos de control para la próxima revisión

Estas vistas son aproximaciones para repetir la comparación. Los tiempos se cuentan desde el principio de cada recorrido.

| Recorrido | Cámara del juego | Qué revisar |
|---|---|---|
| Planta 0 · 00:07 | [Recepción](https://ironbar.github.io/pesadilla-en-veridas/#vista=16.39,1.57,19.36,-0.77,-0.06,72,0,0) | Relación entre mostrador, mampara y escalera |
| Planta 0 · 00:24 | [Sala grande](https://ironbar.github.io/pesadilla-en-veridas/#vista=22.89,1.55,17.42,-0.55,-0.12,72,0,0) | Columnas, filas de mesas y estores |
| Planta 1 · 01:33 | [Puestos del oeste](https://ironbar.github.io/pesadilla-en-veridas/#vista=5.72,5.01,5.5,0.58,-0.26,55,0,0) | Separadores, sillas de malla y equipos |
| Planta 1 · prueba funcional | [Monitor](https://ironbar.github.io/pesadilla-en-veridas/#vista=3.46,4.87,4.4,0,-0.25,56,0,0) | Pulsar E dos veces. Comprobar que solo cambia ese monitor |
| Sótano · 00:18 | [Comedor](https://ironbar.github.io/pesadilla-en-veridas/#vista=26.65,-1.79,19.66,1.57,-0.07,72,0,0) | Longitud de mesas y ventanas altas |
| Sótano · 01:12 | [Salón](https://ironbar.github.io/pesadilla-en-veridas/#vista=29.14,-1.79,15.95,-0.46,-0.1,72,0,0) | Transición entre tarima y césped, posición de sofás |
