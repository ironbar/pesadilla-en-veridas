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
          "effort": "L"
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
          "effort": "L"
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
          "view": "index.html#vista=16.39,1.57,19.36,-0.77,-0.06,72,0,0,1"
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
          "view": "index.html#vista=26.65,-1.79,19.66,1.57,-0.07,72,0,0,1"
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
          "effort": "L"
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
          "view": "index.html#vista=23.25,1.58,17.45,-0.117,-0.12,72,1,1,1"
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
          "view": "index.html#vista=19,1.61,25.9,3.14,-0.08,72,0,0,1"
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
          "view": "index.html#vista=19.06,1.56,18.05,-1.89,0,72,0,0,1"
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
          "effort": "L"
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
          "effort": "L"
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
          "effort": "L"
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
          "view": "index.html#vista=23.25,1.58,17.45,-.117,-.12,72,0,0,1"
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
          "view": "index.html#vista=38.5,4,26.4,0.8,-0.05,72,0,0,0"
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
          "view": "index.html#vista=23.28,1.59,11.42,1.57,-0.04,72,0,0,1"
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
          "view": "index.html#vista=16.29,-1.79,18.26,2.38,-0.16,72,0,0,1"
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
          "effort": "M"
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
          "effort": "L"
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
          "effort": "M"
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
          "view": "index.html#vista=29.36,-1.79,13.84,0,-0.116,72,0,0,1"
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
          "view": "index.html#vista=28.61,-1.76,19.94,-1.52,-0.177,72,0,0,1"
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
          "view": "index.html#vista=5,-1.79,15.8,0,-0.08,72,0,0,1"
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
          "effort": "M"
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
          "effort": "L"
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
          "effort": "M"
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
          "effort": "M"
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
          "effort": "M"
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
          "effort": "S"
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
          "effort": "M"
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
          "effort": "S"
        }
      ]
    }
  ]
};
