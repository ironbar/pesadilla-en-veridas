# Animaciones v71: qué se ve y cómo comprobar si mejora

Diagnóstico previo sobre v70 (`70b9505`). Este documento conserva los criterios fijados antes de implementar. Los dictámenes de la revisión v71 se recogen al final. Se evalúan movimientos visuales cotidianos, sin cambiar las reglas, las colisiones ni el tiempo de las acciones.

## P0 · Levantarse del suelo

En un maniquí con la pose real de v70, tronco, brazos y piernas se enderezan juntos. Al 40 % del movimiento, ambas manos están a más de 50 cm del suelo y ninguna rodilla toma el relevo. El cuerpo parece girar alrededor de un eje, no incorporarse. Durante el último 40 %, el zapato medido se desplaza entre 33 y 49 cm según la orientación inicial.

**Propuesta:** pasar del apoyo de mano o antebrazo a la rodilla y a un pie bajo el cuerpo; extender la cadera al final. No usar la misma curva para cada articulación. La última pose debe enlazar con el reposo sin un salto en hombros y codos.

**Comprobación:** dos orientaciones iniciales, vista lateral, plano fijo y secuencia de 101 fases. Durante cada tramo de apoyo declarado, el punto correspondiente debe quedar a 3 cm o menos del suelo y el pie plantado debe deslizarse 3 cm o menos. Revisar la silueta completa en los tres tipos de cuerpo, no sólo la posición de un marcador.

## P0 · Un parpadeo que cierre el ojo de verdad

En las pruebas de retrato de María y Eduardo, el ojo cerrado conserva una franja oscura y estrías. No es sólo el dibujo: en 240 s de animación se observaron tres saltos de cierre superiores a 0,4 en María y cuatro en Eduardo. En un fotograma a 120 Hz, María pasó de 0,973 (casi cerrado) a 0 (abierto).

**Propuesta:** ajustar el párpado al contorno de cada ojo y separar bajada, contacto y reapertura. Programar los instantes de inicio por personaje para que el parpadeo no se corte al cambiar de período.

**Comprobación:** comparar abierto, a medio cerrar y cerrado en frontal y a tres cuartos. No aceptar un parche visible en reposo. En 240 s a 120 Hz, la variación de cierre entre dos muestras debe ser menor que 0,3. Evaluar los mismos instantes a 30, 60 y 120 Hz.

## P1 · Caminar sin patinar

En un ciclo neutro de Gonzalo, el tobillo de apoyo deriva 12,9 cm durante medio paso; la suela baja hasta 2,5 cm bajo el suelo y el zapato en balanceo apenas despega 1,1 cm. El Cocinero y El Ciego flexionan poco las rodillas.

**Propuesta:** plantar el pie de apoyo, dar espacio a la punta del que avanza y transferir el peso en la pelvis. Conservar velocidades y recorridos. Ajustar los cuerpos por separado: no asumir que los tres modelos comparten el mismo esqueleto.

**Comprobación:** medir deriva y altura mínima/máxima de las suelas en las mismas 32 fases de v70. Mostrar el apoyo y el paso por separado en un encuadre lateral. Comprobar también la marcha de la silueta del menú. El pie no debe atravesar el suelo; la deriva tiene que disminuir sin empeorar el otro pie.

## P1 · Escuchar, mirar y responder

En v70, los ojos sólo oscilan horizontalmente. Al hablar baja la mandíbula pero el cierre pintado de los labios apenas cambia.

**Propuesta:** intercalar fijaciones y cambios de mirada cortos; añadir escucha y respuesta con cejas, mejillas y comisuras, sin modificar la identidad ni mover todo el rostro a la vez.

**Comprobación:** en dos retratos, comparar silencio, atención y respuesta sin audio y al tamaño real de presentación. Revisar que los ojos abiertos y los rasgos se conserven, también en perfiles con gafas. Una expresión de habla no equivale a sincronización con fonemas.

## P1 · Puertas que arranquen y frenen

Desde el Explorador, la puerta cortafuegos pasa de reposo a 3,485° por fotograma a 60 Hz. El penúltimo paso conserva esa misma velocidad; la hoja se para en seco. La corredera del servidor usa igualmente una interpolación lineal. El ascensor ya suaviza sus extremos.

**Propuesta:** modular el giro de la hoja y el desplazamiento de la corredera sin cambiar sensores, tiempos ni umbrales de paso.

**Comprobación:** abrir, cerrar e invertir desde el Explorador. Medir que el primer y último tramo sean más lentos que el central; no debe haber salto al invertir ni discrepancia visible con la colisión.

## P2 · Cámara en reposo y respiración

La oscilación de primera persona está ligada a la entrada de teclado, no a la distancia recorrida. Comprobar al soltar la tecla y frente a una pared antes de cambiarla. Si persiste movimiento con desplazamiento nulo, amortiguarlo hasta el reposo conservando la opción de movimiento reducido. Revisar después la respiración en las pausas de los personajes; evitar sumar dos movimientos al mismo cuello o tronco.

## Referencia y alcance de las pruebas

La biblioteca de movimiento de [Ohio State ACCAD](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) incluye secuencias neutras de marcha, giro y cambios de postura en su [catálogo Female 1](https://accad.osu.edu/sites/accad.osu.edu/files/ACCAD_mocap_Data_Female_1.pdf). Es una referencia para fases y apoyos, no evidencia de que los modelos del juego ya reproduzcan esas capturas. Si se incorporan curvas derivadas, identificar la toma, la adaptación y su licencia.

La puerta se observó en el Explorador. Las demás cifras proceden de escenas de prueba con los modelos o controladores reales de v70, iluminación y cámara fijas. Para la revisión final: conservar cámara, iluminación, postura, escala y fase al comparar v70 con la candidata; distinguir lo probado en pantalla de lo inferido del código. No se midió un teléfono físico.

## Revisión v71

La comparación se hace con la versión v70 anterior, sin cambiar la cámara, la iluminación ni la escala de cada banco. El Explorador proporciona evidencia en el juego para las puertas. Para otros movimientos se han usado modelos o maniquíes neutros. La evaluación no afirma fotorrealismo ni rendimiento móvil real.

- **P0 · Levantarse del suelo — Mejora clara.** En maniquí neutro se distingue apoyo y cambio de peso. En 552 muestras de tres anatomías y dos orientaciones, palma a ~0,9 cm durante 29–40% y suela a 0,1–0,6 cm durante 60–100%, sin deriva horizontal apreciable. Conecta con reposo; faltan contacto con mobiliario y verificación en escenas completas.
- **P0 · Parpadeo — Mejora clara.** Cierre del iris sin franjas oscuras en dos retratos, frontal y 3/4. Los once perfiles pasan 240 s de muestra: salto inferior a 0,30 a 120 Hz, poses iguales a 30/60/120 Hz. El párpado aún parece una textura en plano muy cercano.
- **P1 · Marcha — Mejora clara.** En banco neutro, deriva longitudinal nominal de tobillo 12,94/8,92/7,98 → ≈0 cm (Gonzalo/Ciego/Cocinero). Suelas sin penetración apreciable, 10,50/8,08/7,98 cm de despeje. En el menú, deriva nominal ≤2,2 cm; no se ha medido cada velocidad real.
- **P1 · Expresiones — Mejora parcial.** María y Eduardo separan los labios al hablar; hay pausas y fijaciones verticales/horizontales, cejas y comisuras sutiles. Falta musculatura completa y sincronía con voz; no se probó toda la escena narrativa.
- **P1 · Puertas — Mejora clara.** Desde el Explorador real: primer paso 69%/61% menor, frenado más gradual; 127 posiciones y umbrales de paso idénticos. La curva acelera algo para compensar el arranque, sin cambiar el tiempo.
- **P2 · Cámara y respiración — Mejora parcial.** Balance corporal de reposo suave en la marcha neutra. Pendiente respiración anatómica y cámara: se deja intacta para no desalinearla de los cálculos del juego.

Las pruebas paramétricas independientes recorren 4.224 poses de marcha y comprueban continuidad e igualdad en los instantes compartidos a 30/60 Hz. La prueba de cara verifica 11 perfiles y la de puertas extremos, umbrales, cambios de sentido y movimiento reducido. La comparación de retratos abiertos no detectó un cambio general de su aspecto (diferencia absoluta media RGB menor de 0,2/255 en María y Eduardo). Las pruebas de apoyo de marcha miden el centro del tobillo y el punto inferior de la suela, no la ausencia absoluta de deslizamiento de toda la piel.
