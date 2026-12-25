# v71 · Marcha humana (arte)

La posición de cada personaje, las distancias entre pasos, los controles y el
reloj del juego conservan sus valores originales. La pasada gráfica sustituye
solamente la pose **neutra** mientras Three.js dibuja: registra la pose base,
comprueba que otros gestos no hayan modificado las articulaciones, calcula las
dos piernas y restaura exactamente sus transformaciones y referencias de
geometría tras cada dibujo. Las deformaciones usan mallas de trabajo separadas;
las posiciones y normales originales no se sobrescriben durante esta pasada.
La recuperación del suelo tiene su propio pase gráfico y se excluye.

La marcha tiene fases continuas de contacto, apoyo, elevación del talón y
balanceo. La suela se evalúa contra la propia geometría (no una altura fija del
modelo). El arco de la pierna se calcula con las longitudes de muslo y pierna de
cada rig. En los dos modelos antiguos, el giro de la rodilla se representa
mediante una deformación local y una transformación distal temporal, sin
reparentar el grafo original. La pelvis tiene una altura limitada suavemente
por el alcance de las piernas y un balance lateral pequeño; el reposo añade
un desplazamiento y una oscilación de baja frecuencia. El sistema es
independiente de la frecuencia de dibujo. No hay captura de movimiento importada
ni animaciones de combate nuevas en este módulo.

Referencia visual de marcha ordinaria: *Open Motion Project*,
ACCAD/The Ohio State University, toma Female1_B03_Walk1.bvh
([fuente](https://accad.osu.edu/research/motion-lab/mocap-system-and-data),
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)).
La referencia se consultó para las fases generales; la curva del juego es
analítica y usa sus longitudes y fase existentes, no muestras copiadas.

Prueba independiente: `node tests/actor-motion.js`. Recorre 4.224 poses
paramétricas, verifica el cierre del ciclo, la continuidad al arrancar y parar,
la resolución de articulaciones y la igualdad temporal a 30/60 Hz.
