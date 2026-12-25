# Siluetas de manos en primera persona · v72

La malla y UV siguen siendo las HM08 de [los activos de primera persona](first-person-art.md). No se cambian texturas, personajes, sonido ni reglas de juego.

- Una escultura de mano relajada y otra cerrada sobre una pequeña pieza de madera sirvieron como estudios anatómicos. La cerrada no tiene cruces detectados entre triángulos de dedos distintos con la prueba de abajo. No es una pose funcional de ningún objeto.
- En cuatro de las seis superficies del juego se transfirió parte de esa curvatura, con pesos por falange que priorizan conservar la región distal original. Los cruces medidos pasan de 869 a 195, de 877 a 203, de 406 a 0 y de 292 a 26. Son pares de triángulos, no un porcentaje de realismo ni una prueba de colisión con los objetos.
- Se probaron y rechazaron cambios en las dos manos de la vista compacta de Rescate. Hacían desaparecer dedos o dibujaban huecos muy llamativos. Sus bloques del atlas se conservan idénticos; las dos manos todavía se leen mal en parte. En cambio, la curva antebrazo–muñeca y la manga son compartidas por todos los modelos. El tejido ahora tapa la piel más allá del dobladillo. En la vista vertical del objeto de Aventura también se deja ver el puño que cortaba el encuadre horizontal.
- La mayor parte de la mejora geométrica es discreta a escala de juego. El guantelete es un modelo diferente y no se modifica.

## Reproducción sin descargar dependencias en el juego

Para comprobar el binario final: `python tools/check-hand-overlaps.py --atlas fps-anatomy.bin --check-approved` (NumPy y SciPy). Cuenta cruces de triángulos asignables a dedos distintos. Omite las membranas entre dedos, no cubre toda la auto-intersección ni comprueba el movimiento.

Para rehacer el correctivo, usar los tres ficheros HM08 originales indicados en `first-person-art.md` y trabajar en una carpeta temporal:

```sh
git show 6c19cad:fps-anatomy.bin > estudio/poses-v71.bin
python tools/bake-neutral-hand-study.py --repo . --source "$HM08" --out estudio --variants 7
python tools/correct-fps-hand-surfaces.py --source "$HM08" --input estudio/poses-v71.bin --neutral estudio/palm7.bin --output estudio/poses-v72.bin
```

No se incorporó ninguna imagen ni malla de otro videojuego. Las comparaciones de estudio usaron la cámara de visualización del juego y las mismas condiciones de luz y encuadre.
