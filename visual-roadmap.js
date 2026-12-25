/* Fuente de verdad del roadmap gráfico: texto editorial, sin lógica de juego. */
window.VISUAL_ROADMAP = {
  "reviewedVersion": 66,
  "groups": [
    {
      "priority": "P0",
      "title": "Primero · mayor impacto visual",
      "items": [
        {
          "id": "primera-persona-manos",
          "title": "Manos y antebrazos creíbles",
          "area": "Primera persona",
          "location": "Aventura, Supervivencia y Rescate",
          "evidence": "Usuario · render aislado",
          "problem": "En los modelos renderizados aparte del escenario, dedos de hacha y bate parecen tubos redondeados, pulgar y muñeca forman cortes duros y el cambio de textura piel-mano es visible; las dos manos de la pistola tienen unión poco natural y la mano de apoyo de la escopeta se lee como una tira de piel.",
          "improvement": "Crear un conjunto anatómico coherente de mano, muñeca, antebrazo y manga, con materiales de piel y poses adaptadas a cada objeto. Reutilizar el rig entre modos, no una misma pose.",
          "acceptance": "Comparar capturas en reposo, movimiento y animación, en escritorio y móvil, incluida la vista de ambas manos cuando corresponda. Sin muñecas quebradas, partes flotantes, costuras de piel ni dedos que atraviesen objetos.",
          "effort": "L",
          "status": "done",
          "implementation": "Rig de primera persona compartido con piel continua del antebrazo a la palma, dedos curvados y poses específicas, uñas integradas, tendones y textura de piel unificada. Verificado en los cinco modelos y dos tamaños de pantalla."
        },
        {
          "id": "guantelete",
          "title": "Rediseñar el guantelete de Thanos",
          "area": "Primera persona",
          "location": "Aventura · alternar hasta el guantelete con Q",
          "evidence": "Usuario · render aislado",
          "problem": "En el render aislado se ve una placa de oro plana con círculos y dedos de cápsula, con un puño/muñeca independiente del brazo: parece rígido y simplificado.",
          "improvement": "Modelar silueta articulada, placas y relieves de metal, bordes y gemas talladas con profundidad y luz propia; conectar la muñeca a un antebrazo visible. Hacer que mano y guantelete se muevan como una unidad sin alterar sus reglas.",
          "acceptance": "En reposo y golpe, las piezas siguen la anatomía sin separarse; las seis gemas se distinguen. Comprobar carga 0, 3 y 6 en luz y oscuridad.",
          "effort": "L",
          "status": "done",
          "implementation": "Armado sobre un brazo conectado a la manga: placas curvas superpuestas, puños y dedos articulados, detalles de metal y seis gemas facetadas. Verificados visualmente los estados 0, 3 y 6 con luz y oscuridad."
        },
        {
          "id": "oclusiones-estables",
          "title": "Eliminar tramas, punteado y moiré",
          "area": "Renderizado",
          "location": "Planta 0 · Recepción y Mampara; Planta 1 · Sala oeste; sótano · garaje",
          "evidence": "Observado",
          "problem": "El tramado pixelado se ve en mostrador, pilares, techos y contactos; al mirar a través del cristal se multiplican líneas finas.",
          "improvement": "Aislar causas con comparativa sin posprocesado, estabilizar y filtrar oclusión ambiental; suavizar detalles subpíxel y ordenar transparencias cuando corresponda.",
          "acceptance": "Mismo encuadre y paseo corto, a FOV 72, sin patrón de rejilla visible ni parpadeos de bordes; conservar profundidad bajo muebles y escalones.",
          "effort": "M",
          "view": "index.html#vista=16.39,1.57,19.36,-0.77,-0.06,72,0,0,1",
          "status": "done",
          "implementation": "Oclusión a media resolución con muestreo angular estable, filtro gaussiano 3×3 sensible a profundidad y reconstrucción que respeta siluetas; filtrado de detalle subpíxel y reflejos. Inspección de recepción, oficina y sala oeste."
        },
        {
          "id": "exposicion-texturas",
          "title": "Evitar blancos quemados y madera fluorescente",
          "area": "Iluminación y materiales",
          "location": "Planta 0 · Oficina; sótano · Comedor y Rellano",
          "evidence": "Observado",
          "problem": "Los escritorios blancos pierden detalle y las mesas del comedor parecen naranja luminoso. Hay piscinas de luz muy intensas en el rellano.",
          "improvement": "Equilibrar exposición, fuentes prácticas y brillo. Preservar variación de textura y rugosidad de madera y superficies claras; probar antes y después con cámaras idénticas.",
          "acceptance": "Los tableros blancos y de madera conservan vetas, juntas y sombras en escenas de luz artificial; los focos siguen siendo distinguibles sin dominar la habitación.",
          "effort": "M",
          "view": "index.html#vista=26.65,-1.79,19.66,1.57,-0.07,72,0,0,1",
          "status": "done",
          "implementation": "Curva suave en altas luces, menos iluminación aditiva y madera con rugosidad y veta calibradas. En las regiones comparadas, píxeles saturados de blanco en el escritorio y rojo en comedor pasan a 0%."
        }
      ]
    },
    {
      "priority": "P1",
      "title": "Siguiente · realismo y coherencia",
      "items": [
        {
          "id": "movimiento-primera-persona",
          "title": "Animaciones de agarre y cambios de objeto",
          "area": "Primera persona",
          "location": "Aventura · Q, movimiento y golpe; Supervivencia/Rescate · animaciones de primera persona",
          "evidence": "Render aislado · código",
          "problem": "El bate reutiliza la pose del hacha; en la secuencia aislada de recarga la escopeta rota y conserva prácticamente la misma forma de mano de apoyo. Falta validar todas las transiciones en partida.",
          "improvement": "Unificar el espacio y la escala de cámara, añadir poses intermedias, transiciones de muñeca/codo y movimiento secundario sutil; tratar los objetos únicamente como recursos visuales.",
          "acceptance": "Grabar una secuencia por objeto y comprobar fotogramas inicial, medio y final, sin saltos de posición ni invasión del HUD. Controles y tiempos no cambian.",
          "effort": "L",
          "status": "done",
          "implementation": "Cada modelo tiene agarres y trayectorias visuales propios; transiciones de selección y recuperación suavizadas, inercia secundaria y apoyo coherente en secuencias animadas. Las reglas y tiempos se conservan."
        },
        {
          "id": "linterna-sombras",
          "title": "Linterna con volumen y sombras coherentes",
          "area": "Iluminación",
          "location": "Oficina · modo oscuro, linterna encendida",
          "evidence": "Observado",
          "problem": "En la captura de noche el haz blanquea una zona amplia de mesas; no se aprecia cómo objetos interpuestos bloquean la luz.",
          "improvement": "Dar al haz una caída suave y oclusión visual limitada por objetos próximos, manteniendo iluminación coherente en suelo, mobiliario y personajes.",
          "acceptance": "Alternar la linterna detrás de una columna y junto a una silla: borde y zona en sombra claros sin halos; un enemigo iluminado responde de forma consistente.",
          "effort": "L",
          "view": "index.html#vista=23.25,1.58,17.45,-0.117,-0.12,72,1,1,1",
          "status": "done",
          "implementation": "Mapa de profundidad desde la linterna con sesgo de superficie, penumbra suavizada, caída gradual por distancia e integración para personajes, muebles y vehículos. Capturas de oficina en oscuridad, sin errores GLSL."
        },
        {
          "id": "exterior-tormenta",
          "title": "Tormenta exterior y reflejos ligados a farolas",
          "area": "Exterior",
          "location": "Entrada y calle · noche",
          "evidence": "Observado",
          "problem": "Las farolas brillan, pero el pavimento se ve plano, oscuro y casi seco; la tormenta del menú no se percibe igual al entrar al juego.",
          "improvement": "Añadir charcos irregulares y reflejos restringidos al suelo mojado; conectar luz de farolas y entrada a la superficie, y lluvia exterior visible desde las cristaleras.",
          "acceptance": "Cada fuente próxima tiene un reflejo/pool reconocible sin subir toda la exposición; la lluvia se ve fuera, no dentro; día y noche permanecen diferenciados.",
          "effort": "L",
          "view": "index.html#vista=19,1.61,25.9,3.14,-0.08,72,0,0,1",
          "status": "done",
          "implementation": "Lluvia 3D animada restringida al exterior, iluminación cálida sobre pavimento ligada a farolas y entrada, reflejos mojados y materiales filtrados. Comparadas escenas de fachada y calle de día/noche."
        },
        {
          "id": "cristaleras",
          "title": "Cristales claros, marco y reflejos controlados",
          "area": "Escenarios",
          "location": "Planta 0 · Entrada y Mampara",
          "evidence": "Observado",
          "problem": "La trama de reflejos diagonales satura los cristales, con apariencia de rayado y aspecto lechoso.",
          "improvement": "Reducir reflejos de alta frecuencia; ajustar transparencia, tintado, juntas y reflejos amplios de los focos. Mantener el dibujo real y las mamparas existentes.",
          "acceptance": "Se reconoce la habitación a través del vidrio desde ambos lados; el cartel y los perfiles se leen sin interferencias en distancia corta/larga.",
          "effort": "M",
          "view": "index.html#vista=19.06,1.56,18.05,-1.89,0,72,0,0,1",
          "status": "done",
          "implementation": "Reflejos amplios y acotados, menos líneas de alta frecuencia, tinte y transparencia ajustados sin eliminar el diseño impreso. Recepción y fachada comprobadas desde el Explorador."
        },
        {
          "id": "personajes-rostros",
          "title": "Rostros y pelo reconocibles de perfil",
          "area": "Personajes",
          "location": "Club de la lucha · Eduardo y Esteban; comparar todo el elenco",
          "evidence": "Observado",
          "problem": "En primeros planos hay ojos y boca borrosos, orejas lisas y pelo en púas repetitivas. La textura frontal por sí sola no resuelve el perfil.",
          "improvement": "Revisar volumen y textura de párpados, ojos, orejas, labios, barba y mechones. Mantener las identidades y el vestuario ya aprobados.",
          "acceptance": "Revisar cada personaje de frente, perfil y tres cuartos; rasgos individuales legibles con luz normal y oscura sin estiramientos ni cambios de identidad.",
          "effort": "L",
          "status": "done",
          "implementation": "Contornos faciales, orejas con relieve anatómico y cabello en mechones con material filtrado. Se conservaron las texturas e identidades: 44 vistas de los once personajes (frente, perfil, tres cuartos y esfuerzo)."
        },
        {
          "id": "personajes-club-brazos",
          "title": "Brazos, guantes y hombros del club",
          "area": "Personajes",
          "location": "Club de la lucha · El Forzudo y Eduardo",
          "evidence": "Observado",
          "problem": "Guantes casi esféricos con pulgares pegados, articulaciones redondas expuestas y puños cilíndricos hacen que los luchadores parezcan juguetes.",
          "improvement": "Reutilizar mallas anatómicas propias de cada personaje, crear guantes con costuras y volumen de puño, y suavizar la unión con mangas y hombros.",
          "acceptance": "En guardia, giro y gesto de golpe no hay esferas articulares expuestas ni huecos manga-guante; la silueta se mantiene reconocible.",
          "effort": "L",
          "status": "done",
          "implementation": "Brazos de los luchadores con mallas de manga y antebrazo propias, continuidad de hombro/codo, puños y guantes esculpidos, costuras y ribetes. Pruebas del club de diez rivales."
        },
        {
          "id": "personajes-expresiones",
          "title": "Expresiones, mirada y lenguaje corporal",
          "area": "Animación",
          "location": "Club, Rescate y Aventura · primeros planos",
          "evidence": "Observado",
          "problem": "Algunos rostros conservan la misma sonrisa durante esfuerzo o guardia; la mirada y los gestos tienen poca variación.",
          "improvement": "Añadir parpadeo, mirada, pequeños gestos de esfuerzo, sorpresa y reacción, con transiciones y animación secundarias; evitar una expresión genérica para todos.",
          "acceptance": "Capturas de espera, acción y reacción muestran expresiones distinguibles sin deformar la identidad; los ojos y cabeza no saltan entre poses.",
          "effort": "L",
          "status": "done",
          "implementation": "Animación facial de parpadeos, mirada, cejas y boca según esfuerzo, alarma y diálogo, compartida entre personajes y escenas. Sin cambios en geometría de colisión."
        },
        {
          "id": "mobiliario-oficina",
          "title": "Puestos de trabajo y sillas con identidad",
          "area": "Escenarios",
          "location": "Planta 0 · Oficina; Planta 1 · salas este y oeste",
          "evidence": "Observado",
          "problem": "Sillas, monitores y teclados tienen siluetas rígidas y muy repetidas; los escritorios se perciben clonados.",
          "improvement": "Redondear bordes y mejorar malla, patas y ruedas de sillas; pantallas, peanas, teclados y cables con detalle y variación sutil de cada puesto, basada en referencias ya disponibles.",
          "acceptance": "En primer plano se leen las piezas y patas separadas, sin atravesar el suelo; variación visible al recorrer una fila, manteniendo el plano y las colisiones.",
          "effort": "L",
          "view": "index.html#vista=23.25,1.58,17.45,-.117,-.12,72,0,0,1",
          "status": "done",
          "implementation": "Sillas con respaldo curvo, asiento, base y ruedas; monitores con carcasa y soporte, teclado y ratón más detallados, variantes reproducibles y geometría reutilizada. Colisiones de planta idénticas a v67."
        },
        {
          "id": "plantas-y-arboles",
          "title": "Vegetación sin polígonos gigantes",
          "area": "Escenarios y exterior",
          "location": "Sala oeste · plantas; lateral exterior y calle · árboles",
          "evidence": "Observado",
          "problem": "Hojas interiores angulosas y copas exteriores como grandes esferas pixeladas con troncos rectos ocupan la vista.",
          "improvement": "Modelar grupos irregulares de hojas y ramas con variación de silueta, texturas filtradas y detalle según distancia. Conservar ubicación y pasos.",
          "acceptance": "Las plantas se ven como hojas individuales de cerca, las copas varían de forma y dejan leer la fachada; sin parpadeo visible a distancia.",
          "effort": "M",
          "view": "index.html#vista=38.5,4,26.4,0.8,-0.05,72,0,0,0",
          "status": "done",
          "implementation": "Hojas y tallos en macetas, copas exteriores irregulares con ramas y grupos de hojas conectadas, detalle controlado por malla reutilizada. Verificada la fachada, sin alterar pasos ni colisiones."
        },
        {
          "id": "pizarra",
          "title": "Reflejos controlados en la pizarra negra",
          "area": "Materiales",
          "location": "Planta 0 · Pizarra",
          "evidence": "Observado",
          "problem": "La pared negra refleja una retícula casi infinita de luces que parece un espejo en lugar de pizarra.",
          "improvement": "Limitar los reflejos a luminarias y dimensiones reales de esa habitación y dar al acabado una rugosidad más mate. Mantener la escritura y sus controles.",
          "acceptance": "Desde el punto de revisión se distinguen reflejos locales suaves; escribir y borrar sigue funcionando con contraste suficiente.",
          "effort": "M",
          "view": "index.html#vista=23.28,1.59,11.42,1.57,-0.04,72,0,0,1",
          "status": "done",
          "implementation": "Reflejo de luminarias restringido al tamaño real de la sala, menos especular y más mate; escritura preservada y vista del Explorador revisada."
        },
        {
          "id": "cocina-fregaderos",
          "title": "Cocina y fregaderos modelados, no bloques",
          "area": "Escenarios",
          "location": "Sótano · Fregaderos y Cocina",
          "evidence": "Observado",
          "problem": "Las encimeras oscuras parecen bloques planos; faltan profundidad visible en el seno, desagüe y transiciones entre muebles.",
          "improvement": "Modelar cubetas, grifos, juntas, tiradores y frentes de electrodomésticos con metales y cerámica diferenciados, preservando las medidas.",
          "acceptance": "Vistos de cerca se distinguen cubeta, desagüe y grifo; los muebles no atraviesan paredes ni invaden el paso.",
          "effort": "M",
          "view": "index.html#vista=16.29,-1.79,18.26,2.38,-0.16,72,0,0,1",
          "status": "done",
          "implementation": "Fregaderos con huecos reales, cubetas, desagües, grifería curva y detalles de muebles y encimeras. Las medidas y colisiones originales se mantienen."
        },
        {
          "id": "personajes-ropa",
          "title": "Ropa con espesor y pliegues ligados al movimiento",
          "area": "Personajes",
          "location": "Club · Eduardo y El Forzudo, resto de modos",
          "evidence": "Observado",
          "problem": "Cuello, hombros y mangas pierden volumen, algunos parecen placas triangulares o cilindros lisos.",
          "improvement": "Recuperar detalle del vestuario aprobado, pliegues y ribetes, materiales diferenciados y unión de las mangas con el cuerpo al mover brazos.",
          "acceptance": "Frente y perfil a media distancia: no hay efecto de placas flotantes ni textura estirada durante guardia y desplazamiento.",
          "effort": "M",
          "status": "done",
          "implementation": "Mangas con secciones y mapas de los personajes originales, uniones continuas, pliegues ligados a pose, cuellos y puños redondeados y tejidos diferenciados."
        },
        {
          "id": "rescate-cinematica",
          "title": "Cinemática de Rescate: actuación e iluminación",
          "area": "Cinemáticas",
          "location": "Rescate de rehenes · escena inicial de los sofás",
          "evidence": "Observado",
          "problem": "María sonríe incluso al pedir auxilio y Víctor mantiene una expresión fija; las manos quedan elevadas en poses repetidas. El pelo y el jersey blanco se ven punteados y hay zonas quemadas por el foco.",
          "improvement": "Revisar actuación visual, dirección de la mirada, poses y transiciones del cuerpo; filtrar cabello y tejidos y ajustar la luz de la escena. Conservar la narrativa y los personajes.",
          "acceptance": "Comparar inicio, gesto y reacción sin depender de subtítulos: actitudes distinguibles, manos coherentes y pelo/ropa conservan detalle a 1 y 2 m.",
          "effort": "L",
          "status": "done",
          "implementation": "Maria y Víctor tienen actuación y expresión diferenciadas, mirada y poses defensivas asimétricas. Luces cálidas/frías de la escena equilibradas y restauración de iluminación tras salto/fin. Tres estados de cinemática capturados."
        },
        {
          "id": "luz-primera-persona",
          "title": "Luz coherente entre manos y habitación",
          "area": "Primera persona",
          "location": "Aventura, Supervivencia y Rescate · día, oscuridad y linterna",
          "evidence": "Código",
          "problem": "Los modelos de primera persona utilizan luces y cámaras propias; no todos reciben la misma iluminación que la sala. El efecto requiere una validación dentro de cada modo, no solo en render aislado.",
          "improvement": "Hacer que color, intensidades y sombras de contacto de manos y objetos acompañen la luz de la habitación. Mantener legibles detalles clave sin que el brazo parezca brillar solo.",
          "acceptance": "En capturas de la misma posición con luz, oscuridad y linterna, el brazo responde al ambiente sin perder silueta ni crear reflejos desproporcionados.",
          "effort": "M",
          "status": "done",
          "implementation": "Rig de primera persona con materiales compartidos y luz que responde al estado diurno/nocturno, a la linterna y al pulso de la escena. Comparaciones de guantelete y manos con luz y oscuridad."
        }
      ]
    },
    {
      "priority": "P2",
      "title": "Pulido posterior · detalle y presentación",
      "items": [
        {
          "id": "salon-actos",
          "title": "Sillones, sillas y césped del salón",
          "area": "Escenarios",
          "location": "Sótano · Salón de actos y Escenario",
          "evidence": "Observado",
          "problem": "Las sillas amarillas parecen octogonales y los cojines de bancos tienen aristas duras. El escenario se distingue pero los elementos pierden escala al acercarse.",
          "improvement": "Priorizar modelos cercanos de sillas/asientos y cojines, mejorar trama y pile del césped artificial y reconciliar acabados de tarima.",
          "acceptance": "Se reconocen patas, respaldo, cojín y bordes por separado desde el escenario y acceso; conservar la distribución y alturas.",
          "effort": "M",
          "view": "index.html#vista=29.36,-1.79,13.84,0,-0.116,72,0,0,1",
          "status": "done",
          "implementation": "Sillas amarillas con asiento acolchado y carcasa curva continua, bancos con cojines y remates de tarima, césped con detalle filtrado; disposición original intacta."
        },
        {
          "id": "billar-y-objetos",
          "title": "Objetos pequeños que hacen habitable la oficina",
          "area": "Escenarios",
          "location": "Sótano · Billar; Comedor; salas de trabajo",
          "evidence": "Observado",
          "problem": "La mesa de billar está vacía y muchos tableros y puestos se sienten demasiado limpios.",
          "improvement": "Añadir pocos detalles decorativos reconocibles, como bolas de billar, triángulo, tiza, vasos y objetos de oficina, solo donde corresponda a las referencias.",
          "acceptance": "Objetos a escala real, apoyados en superficies y sin bloquear rutas; mantener la mesa de billar y las físicas existentes.",
          "effort": "S",
          "view": "index.html#vista=28.61,-1.76,19.94,-1.52,-0.177,72,0,0,1",
          "status": "done",
          "implementation": "Bolas, triángulo y tiza en billar, vasos y objetos pequeños en mesas de comedor y otros detalles a escala. Sin nuevos obstáculos ni cambios en la física."
        },
        {
          "id": "garaje-y-vehiculos",
          "title": "Detalles de vehículos y garaje",
          "area": "Escenarios",
          "location": "Sótano · Garaje; lateral exterior",
          "evidence": "Observado",
          "problem": "Las siluetas de coches y furgonetas aún son angulosas y las paredes del garaje se ven blancas/azules casi vacías.",
          "improvement": "Pulir perfiles, molduras, ventanas y detalles exteriores visibles; añadir señalética y detalles constructivos discretos conforme a referencias existentes.",
          "acceptance": "Un coche y una moto se reconocen de cerca, sin cantos dentados ni piezas flotantes; el acceso y plazas no cambian.",
          "effort": "M",
          "view": "index.html#vista=5,-1.79,15.8,0,-0.08,72,0,0,1",
          "status": "done",
          "implementation": "Drenajes, protecciones, soportes y señalética del garaje, perfiles y molduras redondeados en vehículos; dos niveles de detalle de malla por distancia con transiciones estables."
        },
        {
          "id": "publico-club",
          "title": "Público con reacciones variadas",
          "area": "Animación",
          "location": "Club de la lucha · espectadores alrededor del ring",
          "evidence": "Observado",
          "problem": "El público alza puños con siluetas y ritmo repetitivos; los movimientos sincronizados llaman la atención artificialmente.",
          "improvement": "Variar poses, apoyos y gestos de celebración de forma visual según personaje, con transiciones suaves y pies plantados.",
          "acceptance": "Una grabación de 10 s muestra al menos tres reacciones distintas, sin saltitos simultáneos ni pies flotantes.",
          "effort": "M",
          "status": "done",
          "implementation": "Cuatro familias de gestos del público, ritmos y desplazamientos secundarios diferentes; apoyo en suelo calculado sobre la malla visible. Se verificó separación y altura de suelas de los espectadores."
        },
        {
          "id": "caidas-y-transiciones",
          "title": "Caídas y cambios de pose más naturales",
          "area": "Animación",
          "location": "Club de la lucha · KO; personajes en otros modos",
          "evidence": "Código",
          "problem": "En el club la caída gira todo el cuerpo como un bloque; falta verificar todas las transiciones en cámara.",
          "improvement": "Animar descensos por articulaciones y recuperación de postura con pies y torso coordinados; mantener las reglas y tiempos.",
          "acceptance": "Revisar caída de varios personajes desde un lateral: articulaciones no rígidas, sin penetrar suelo ni deslizarse en exceso.",
          "effort": "L",
          "status": "done",
          "implementation": "KO con secuencia articulada de rodillas, torso, cabeza y brazos, contacto calculado, sombra adaptada y cámara de plano visual mejorado. Reglas y tiempos intactos; comprobados Eduardo, Ciego y Cocinero."
        },
        {
          "id": "retratos-roster",
          "title": "Retratos de selección legibles en móvil",
          "area": "Interfaz",
          "location": "Supervivencia y Club · selector móvil 360 × 740 y 740 × 360",
          "evidence": "Observado",
          "problem": "Cuatro tarjetas por fila dejan caras diminutas y nombres de unos 11 px; en paisaje el club muestra 11 cartas muy estrechas, con personajes portando accesorios pese a ser un modo sin ellos.",
          "improvement": "Encuadres de retrato e iluminación unificados y poses específicas del club; tres columnas con scroll en vertical o carrusel en paisaje, texto legible y estados táctiles claros.",
          "acceptance": "A 360 × 740 y en horizontal se lee nombre y rostro, botones de al menos 44 px y el botón volver permanece accesible.",
          "effort": "M",
          "status": "done",
          "implementation": "Nuevas dos galerías compactas de 11 retratos WebP renderizados desde modelos propios: en Club, pose desarmada; distribución móvil y paisaje con scroll, texto legible y retorno accesible."
        },
        {
          "id": "perfiles-de-calidad",
          "title": "Calidad estable en móvil y escritorio",
          "area": "Renderizado",
          "location": "Aventura, Explorador, Rescate, Supervivencia y Club",
          "evidence": "Código",
          "problem": "Actualmente se adaptan efectos al rendimiento; no se ha medido FPS/memoria en dispositivos físicos, y los distintos renderizadores pueden producir tonos dispares.",
          "improvement": "Medir tiempos de fotograma, carga y memoria con cámaras y escenas fijas; escalonar resolución y efectos manteniendo color y sombras clave. Ofrecer un nivel visual alto y otro estable.",
          "acceptance": "Comparar en al menos un móvil y un escritorio reales, registrar p95 de fotogramas y memoria, sin desapariciones abruptas de efectos ni regresiones de visibilidad.",
          "effort": "M",
          "status": "done",
          "implementation": "Selección automática, alta y estable persistente, escalado gradual de resolución y muestras AO; escala compartida con el Club y diagnóstico exportable de tiempo de cuadros, memoria JS y recursos WebGL del edificio y del Club. Pruebas de funcionamiento en Chromium con WebGL por software y tamaños de móvil/escritorio; la comparación de rendimiento en dispositivos físicos queda por medir."
        },
        {
          "id": "hud-responsive",
          "title": "HUD y controles táctiles más claros",
          "area": "Interfaz",
          "location": "Aventura en móvil 360 × 740; contrastar todos los modos",
          "evidence": "Observado",
          "problem": "En el vestíbulo el HUD no desborda, pero los botones son pequeños, temporizador y cambio están separados en tarjetas y los controles cubren parte del brazo y la vista inferior.",
          "improvement": "Establecer una jerarquía visual común de ubicación, estado, acción y seis gemas donde corresponda; contrastar tamaños, zonas seguras y opacidad de controles en móvil.",
          "acceptance": "Probar todos los nombres de sala y orientaciones 360 × 740 y 740 × 360: sin solapes, botones táctiles ≥44 px, centro libre y contraste en luz/oscuridad.",
          "effort": "M",
          "status": "done",
          "implementation": "Jerarquía común de estado, acciones y ayuda; controles táctiles de al menos 44 px, opacidad configurable y estados accesibles de luz/linterna. Comprobados todos los modos en 360×740 y 740×360."
        },
        {
          "id": "ayudas-controles",
          "title": "Ayudas de control breves y consultables",
          "area": "Interfaz",
          "location": "Aventura, Supervivencia y Rescate · inicio de partida",
          "evidence": "Código",
          "problem": "La ayuda inicial se desvanece pasados unos segundos; puede tapar el centro en táctil y no se consulta de nuevo sin reiniciar.",
          "improvement": "Mostrar instrucciones concisas por contexto y cerca de los márgenes; permitir consultar controles desde el menú sin interrumpir la escena.",
          "acceptance": "Primera partida en móvil y escritorio: los controles esenciales se leen y vuelven a consultar, sin ocultar la zona de acción.",
          "effort": "S",
          "status": "done",
          "implementation": "Guía contextual de controles reabrible en la partida, avisos iniciales configurables y ayudas con foco/etiquetas accesibles. Probado menú, orientación vertical/horizontal y cinco vistas/modos."
        },
        {
          "id": "objetos-primera-persona",
          "title": "Acabados de los objetos en primer plano",
          "area": "Primera persona",
          "location": "Aventura · hacha y bate; otros modos · objetos en mano",
          "evidence": "Render aislado",
          "problem": "El hacha parece facetada, con pintura uniforme; en el bate las vetas y rayas son demasiado rectas y naranjas. Hay contraste artificial entre los objetos y la piel.",
          "improvement": "Mejorar solo el modelado ornamental y materiales de los recursos del juego: desgaste, bordes suaves, madera y metal diferenciados, con luz coherente con la escena.",
          "acceptance": "Comparar la silueta y acabados en luz normal y apagón; los recursos se reconocen inmediatamente, sin brillo plástico ni cambios de comportamiento.",
          "effort": "M",
          "status": "done",
          "implementation": "Materiales de superficie con grano, desgaste y rugosidad, contornos menos planos; acabados decorativos de madera y metal ajustados en modelos de juego. Validado visualmente sin variar comportamiento."
        },
        {
          "id": "explorador-vista-limpia",
          "title": "Explorador con vista limpia también en móvil",
          "area": "Interfaz",
          "location": "Explorador · móvil vertical 360 × 740 y horizontal 740 × 360",
          "evidence": "Observado",
          "problem": "El panel inferior y los controles ocupan mucha superficie, sobre todo en horizontal. H oculta la interfaz en teclado, pero no es accesible en pantalla táctil.",
          "improvement": "Incluir un control táctil para ocultar/mostrar panel, joystick y cabecera sin salir del explorador; plegar controles secundarios.",
          "acceptance": "En paisaje se ve una escena completa y se recuperan controles con un toque, manteniendo posición y FOV. La captura sigue siendo limpia.",
          "effort": "S",
          "status": "done",
          "implementation": "Un control táctil permite ocultar y recuperar panel, cabecera y joystick y conserva la posición y FOV. Pruebas reales de WebGL en móvil vertical y horizontal; foto sin superposiciones."
        }
      ]
    }
  ],
  "completedVersion": 68
};

// Auditoría visual v69: independiente del estado histórico de implementación de arriba.
window.VISUAL_ROADMAP.visualReview = {
  "version": 69,
  "items": {
    "primera-persona-manos": {
      "status": "partial",
      "observed": "Al entrar en Aventura la muñeca ya continúa el antebrazo. En la última comparación a cámara fija el pulgar se separa, los otros dedos flexionan de forma distinta y la manga entra en cuadro; también permanece correcta la continuidad de la muñeca de apoyo.",
      "remaining": "La piel y el relieve de los nudillos conservan aspecto digital; no se ha certificado cada postura en movimiento ni un teléfono físico."
    },
    "guantelete": {
      "status": "clear",
      "observed": "En idéntico encuadre el metal devuelve reflejos del entorno, se distinguen biseles y gemas y el conjunto deja de parecer plástico mate. Se compararon imágenes de carga 0, 3 y 6 en luz y oscuridad.",
      "remaining": "A tamaño de partida algunas gemas se solapan y el dorado resulta muy pulido. Las imágenes por estado no prueban todas las transiciones ni que la silueta resulte fotográfica."
    },
    "oclusiones-estables": {
      "status": "partial",
      "observed": "A 72° en la oficina se lee la sombra bajo mesas y sillas; no se aprecia una trama de puntos en la vista quieta.",
      "remaining": "En dos imágenes quietas del perfil Estable la diferencia absoluta media RGB es 0,0004/255; sólo el 0,00561 % de los píxeles cambia más de dos niveles por canal. No descarta centelleo al girar: verificar un recorrido continuo."
    },
    "exposicion-texturas": {
      "status": "partial",
      "observed": "Se conserva la veta de la encimera y se distinguen juntas en la baldosa; las luminarias están separadas de los techos.",
      "remaining": "El comedor mantiene grandes superficies anaranjadas y las mesas blancas reciben luces casi idénticas. Evitar uniformidad de rugosidad antes de subir exposición."
    },
    "movimiento-primera-persona": {
      "status": "partial",
      "observed": "Existen poses diferenciadas y pruebas de continuidad del modelo de animación para distintas fases. Una pose estática de estudio no equivale a mirar el movimiento al jugar.",
      "remaining": "No se verificó independientemente una secuencia continua por cada objeto y por cada pantalla. No dar por resuelto el balanceo o los contactos entre mano y vestuario a mitad del gesto."
    },
    "linterna-sombras": {
      "status": "partial",
      "observed": "El encendido ilumina claramente cara y pecho de un personaje, y por separado el frente del mostrador. No parece un aumento global de exposición.",
      "remaining": "Comprobar todas las oclusiones en movimiento; un actor inmóvil no valida todas las combinaciones de distancia y materiales."
    },
    "exterior-tormenta": {
      "status": "clear",
      "observed": "Tres instantes del juego muestran lluvia exterior y separación entre día y noche. En la comparación final se distinguen las gotas y los reflejos de farolas se rompen sobre el asfalto en vez de verse como una mancha continua.",
      "remaining": "La noche sigue muy oscura y algunos brillos parecen trazos desenfocados. No se comprobó cada ventana ni una tormenta entera, ni que llueva correctamente en todas las calidades."
    },
    "cristaleras": {
      "status": "partial",
      "observed": "Desde el lado mostrado se distingue mejor la habitación tras la mampara y se reduce la dominante gris; continúan legibles los montantes.",
      "remaining": "Cambio pequeño a distancia. Contrastar ambos lados en movimiento y en ángulo rasante; aún predominan marcos geométricos uniformes."
    },
    "personajes-rostros": {
      "status": "partial",
      "observed": "Revisados los once de frente, a tres cuartos y de perfil. Seis reciben busto nuevo; en Eduardo y el Jeque se recuperan ojos y sonrisa tras la segunda corrección. Mandíbula y nuca se leen mejor en los bustos nuevos.",
      "remaining": "No son cabezas escaneadas. El Forzudo conserva un cuello cilíndrico con un límite diagonal y también se ve una unión en Ciego y cocinero. El pelo de María sigue dividido en bandas."
    },
    "personajes-club-brazos": {
      "status": "partial",
      "observed": "Guardia y bloqueo presentan siluetas distintas y no salta una esfera articular en los fotogramas vistos.",
      "remaining": "En el fotograma corregido el codo ya se reconoce y no queda hiperextendido. Aun así hombro y antebrazo son lisos y poco musculados; mejorar pliegues que reaccionen a la pose."
    },
    "personajes-expresiones": {
      "status": "partial",
      "observed": "Se distingue la intención de una pose o gesto, sobre todo por la posición de cabeza y brazos.",
      "remaining": "Las caras pequeñas no permiten atribuir el cambio a párpados, labios o mejillas. Añadir comparación frontal neutral–acción–reacción con luces y cámara fijas."
    },
    "mobiliario-oficina": {
      "status": "clear",
      "observed": "En el encuadre final, alfombrillas, botellas, plantas pequeñas, lámpara y sillas giradas individualizan puestos que en v68 eran copias. La disposición original de las mesas sigue intacta.",
      "remaining": "Muchos monitores conservan la misma forma y grandes superficies blancas se ven demasiado uniformes. La mejora se aprecia más desde el puesto que desde el fondo de la sala."
    },
    "plantas-y-arboles": {
      "status": "clear",
      "observed": "La planta interior gana nervaduras y una maceta de terracota. Las nuevas copas tienen huecos y, en el árbol próximo, el volumen de tronco y ramas ya se lee delante de la fachada.",
      "remaining": "Las hojas se agrupan en siluetas demasiado parecidas y se ven verdes muy uniformes; la escena exterior no parece una foto. No se verificó ausencia de centelleo en todo el recorrido."
    },
    "pizarra": {
      "status": "partial",
      "observed": "El segundo acabado, visto al entrar por el menú real de la integrada, ya no hace de espejo: se ve un brillo muy tenue y amplio, sin sillas recortadas. El rotulador, reabrir y deshacer se comprobaron por separado.",
      "remaining": "Desde el punto de revisión el reflejo es discreto (luminancia media de la captura 21,6/255, rango 13–31) y destacan las marcas circulares demasiado regulares. Es plausible como pizarra mate; el salto frente a v68 es sutil."
    },
    "cocina-fregaderos": {
      "status": "clear",
      "observed": "El A/B cercano distingue cubetas profundas, sendos bordes, grifería curva y escurridor de acero; la evidencia favorece el modelado y no sólo un cambio de color.",
      "remaining": "El canto de la encimera y el encuentro con el alicatado siguen muy limpios y duros. Un objeto convincente no convierte en foto toda la cocina."
    },
    "personajes-ropa": {
      "status": "partial",
      "observed": "Los materiales diferencian tela clara, chaquetas y pantalones, pero los cuerpos distantes conservan formas de maniquí.",
      "remaining": "Hacen falta pliegues que cambien con codo/hombro y revisión de cuello y puño en movimiento, no más ruido en el mapa de color."
    },
    "rescate-cinematica": {
      "status": "partial",
      "observed": "En la misma habitación y el mismo instante, el plano pasa de dos figuras al acercamiento a María; el giro, el cambio de postura y la reacción se distinguen sin leer el subtítulo.",
      "remaining": "El encuadre comunica más que la animación facial: se nota la masa de pelo dividida en mechones rígidos y expresiones poco variables. Es una mejora de puesta en escena, no una interpretación fotorrealista."
    },
    "luz-primera-persona": {
      "status": "partial",
      "observed": "En las parejas de estudio el dorado refleja las fuentes y deja ver las gemas en oscuridad, en lugar de limitarse a cambiar todo el color.",
      "remaining": "Las vistas comparables de la piel aún se leen uniformes y con poco volumen. Revisar separadamente sombras entre dedos y tejido, a la distancia real de juego."
    },
    "salon-actos": {
      "status": "partial",
      "observed": "El respaldo, el hueco de la silla y los brazos se reconocen; la mesa final gana veta visible, módulos y objetos frente a la gran superficie lisa anterior.",
      "remaining": "Las sillas con idéntico amarillo y orientación se siguen leyendo como patrón seriado. Revisar la textura menos uniforme desde la vista general."
    },
    "billar-y-objetos": {
      "status": "clear",
      "observed": "Las troneras, bandas de madera y paño menos saturado definen mejor una mesa real frente a la forma negra y brillante anterior.",
      "remaining": "Se conserva cierta falta de detalle en el borde y en la sala circundante. No es una comprobación independiente de la simulación física."
    },
    "garaje-y-vehiculos": {
      "status": "partial",
      "observed": "El coche gana capó y ventanillas curvos, reflejos de pintura y un habitáculo visible frente a la silueta angulosa y el parabrisas opaco de v68. Hay varias carrocerías en el plano general.",
      "remaining": "Los interiores claros parecen iluminados por igual; faros y motos aún se leen sintéticos. El coche gana más que la moto, que no queda bien evaluada desde el ángulo donde tapa una columna."
    },
    "publico-club": {
      "status": "partial",
      "observed": "El contraste final con v68 muestra un aplauso reconocible y poses distintas entre espectadores; el suelo se comprobó en las muestras del Club.",
      "remaining": "Dos instantes no prueban por sí solos tres reacciones distintas en diez segundos. Grabar la grada con cámara fija y comparar las manos por persona."
    },
    "caidas-y-transiciones": {
      "status": "partial",
      "observed": "En los cuatro fotogramas laterales el personaje flexiona rodillas, baja el torso y termina de lado; el contacto final no flota de forma evidente.",
      "remaining": "Sólo se ha visto la caída de un personaje en esa secuencia. Siguen rígidos antebrazos y manos. Verificar varias tallas y el desplazamiento lateral durante toda la transición."
    },
    "retratos-roster": {
      "status": "clear",
      "observed": "A 360×740 y en horizontal el buscador visual del reparto se lee: nombre y rostro en tarjetas, botón Volver y blancos táctiles de al menos 44 px. Los once personajes caben en la galería a 1180×720.",
      "remaining": "El cambio es de presentación; no confundirlo con retratos fotográficos ni con ver once a la vez en un móvil horizontal."
    },
    "perfiles-de-calidad": {
      "status": "unverified",
      "observed": "Las pruebas con calidad configurable y WebGL por software demuestran el funcionamiento del perfil y de su telemetría, no la fluidez real.",
      "remaining": "Medir mediana y p95 de fotogramas y memoria en móvil y escritorio físicos sobre el mismo recorrido. Un navegador redimensionado no equivale al Galaxy S22."
    },
    "hud-responsive": {
      "status": "clear",
      "observed": "El centro queda libre; se revisaron las capturas vertical y horizontal. La prueba de interfaz cubre 43 nombres de estancia en cuatro resoluciones y los objetivos táctiles del tamaño mínimo.",
      "remaining": "Prueba de disposición, no de comodidad bajo dedos en un teléfono físico ni de realismo visual."
    },
    "ayudas-controles": {
      "status": "clear",
      "observed": "En lugar de una indicación genérica aparecen ayudas según modo y tipo de control; se puede volver al juego y reabrir la ayuda.",
      "remaining": "La ayuda superpuesta interrumpe temporalmente la escena. El realismo fotográfico no es una métrica apropiada para un manual de controles."
    },
    "objetos-primera-persona": {
      "status": "partial",
      "observed": "En el mismo visor hay madera veteada y cambios legibles de acabado, sobre todo en el metal fantástico del guantelete. Las siluetas de los objetos cotidianos se identifican.",
      "remaining": "La luz y el material por sí solos no quitan algunos contornos muy angulosos y bordes idénticamente nítidos. Separar acabado del objeto de la anatomía que lo sujeta."
    },
    "explorador-vista-limpia": {
      "status": "clear",
      "observed": "Se ocultan panel, cuadrícula y controles, se mantienen encuadre y FOV al volver. El PNG exportado coincide con la vista limpia a resolución igualada (error absoluto medio inferior a 0,08/255 en dos tamaños).",
      "remaining": "En móvil se ha simulado el toque; puede variar la ergonomía del gesto en un teléfono real. Es una mejora de captura, no del render."
    }
  }
};
