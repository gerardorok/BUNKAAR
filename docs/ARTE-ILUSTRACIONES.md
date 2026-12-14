# Arte por ilustraciones (prototipo v0.15, pendiente de aprobación)

## Por qué
El dibujo procedural en Canvas 2D (vectores y también un intento de render 3D por código)
no alcanza la referencia artística (novela gráfica semirrealista). Se propone que cada
personaje tenga **ilustraciones independientes** y que el juego las cargue y las anime.

## Qué hay implementado (real)
- `prototype/js/art-images.js`: lee `prototype/img/personajes/<id>/` según el manifiesto `BK.ARTIMG`.
  - Retrato de ficha y miniaturas: recorte automático centrado en la cara.
  - Expresión según el estado de ánimo: neutral; preocupada (triste, con miedo o tenso); enojada; cansada (cansancio o herida).
  - Muerte (gris) y herida (tinte rojo): son efectos de estado del juego, no filtros artísticos.
  - Figura en el refugio: la ilustración de cuerpo entero, con sombra, giro según la dirección y movimiento sencillo (caminar, trabajar, celebrar, respirar).
  - Si falta una imagen o todavía no cargó, se usa el arte procedural de v0.14. Los demás personajes siguen igual.
- Se puede desactivar con `BK.ART_IMAGES = false`.

## Imágenes del prototipo: provisionales
Las imágenes de Irene y Tomasz que hay ahora en `img/personajes/` están **recortadas de la hoja
de referencia** y sirven solo para comprobar la integración. No son arte final. Además, su
vestuario no coincide con el canon: la Irene canónica viste un suéter sobre el uniforme
quirúrgico verde azulado y el Tomasz canónico, un overol con chaleco reflectante.

## Especificación por personaje (producción)
| Archivo | Formato | Tamaño | Notas |
|---|---|---|---|
| `retrato.webp` | 4:5 | 840×1050 | Busto en 3/4 con fondo oscuro neutro |
| `neutral/preocupada/enojada/cansada.webp` | 4:5 | 420×525 | Mismo encuadre y luz que el retrato |
| `figura.png` | transparente | unos 400 px de alto | Cuerpo entero en 3/4, de pie, con los pies en el borde inferior |
| (opcional) `sentada.png`, `tumbada.png`, `trabaja.png` | transparente | igual | Poses que hoy solo se aproximan deformando la imagen |

Las reglas de estilo están en la hoja de referencia: proporciones realistas, entintado fino,
sombreado por planos, luz cálida lateral con contraluz frío y paleta apagada. La identidad
(edad, rasgos y ropa) sale de `data.js` y `art-looks.js`, sin inventar nada.

## Limitación conocida
Sin ilustraciones de pose, las posturas sentada y tumbada y la de subir la escalera se aproximan aplastando o
girando la figura. Para un resultado convincente hacen falta esas poses ilustradas.
