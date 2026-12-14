# Pilotos de arte: Irene y Tomasz

Estado: **en preparación**. Faltan las ilustraciones originales. Las imágenes actuales de
`prototype/img/personajes/` son recortes provisionales de la lámina de referencia y se
sustituirán; no son arte final.

## 1. Qué se entrega por personaje
| Archivo | Contenido | Formato |
|---|---|---|
| `retrato` | Busto en 3/4, mirando ligeramente hacia la izquierda del cuadro, fondo oscuro neutro | 4:5, 1024×1280 o más |
| `neutral`, `preocupada`, `enojada`, `cansada` | Mismo encuadre, luz y ropa que el retrato; solo cambia la expresión | 4:5 |
| `figura` | Cuerpo entero en 3/4, de pie, con los pies visibles | Fondo transparente, o gris plano #808080 sin degradado; 1024 px de alto o más |

## 2. Cómo se garantiza la coherencia
1. **Hoja de modelo primero.** Se genera una sola imagen por personaje con:
   - cabeza de frente, en 3/4 y de perfil;
   - cuerpo entero de frente y en 3/4.

   Esa imagen fija la identidad: cara, proporciones y ropa. No se sigue hasta que la apruebe el director creativo.
2. **Todo lo demás se genera adjuntando la hoja de modelo** como referencia, con la indicación
   «la misma persona, misma cara y misma ropa». Se repite cada imagen hasta que coincida.
3. **Control al importar:**
   - el retrato y la figura se comparan lado a lado en `screenshots/pilotos/`;
   - se rechaza cualquier imagen con otra forma de cara, otra edad aparente, otra ropa o manos deformes.
4. **Importación:**
   ```
   python3 herramientas/importar_arte.py irene <carpeta>
   node herramientas/capturas_pilotos.js
   ```
   El segundo comando genera capturas con el arte nuevo y con el anterior.

## 3. Bloque de estilo (va en todos los prompts)
> Ilustración de novela gráfica semirrealista, dibujada a mano. Anatomía y proporciones humanas
> reales, sin exageración caricaturesca. Entintado fino y seguro, de grosor variable, con más peso
> en las sombras. Sombreado por planos definidos, sin degradados de aerógrafo. Luz principal cálida
> lateral y un contraluz frío y tenue. Paleta apagada y terrosa, con saturación baja. Piel con
> textura dibujada (poros insinuados, ojeras, arrugas según la edad), nada plástico. Ambiente:
> superviviente de un refugio subterráneo tras un brote; ropa gastada, sucia y remendada, sin
> aspecto de uniforme nuevo. No es fotografía, no es 3D, no es anime y no es estilo infantil. Sin
> texto, sin marco, sin firma.

## 4. Irene Valcárcel Mora
Rasgos tomados de `data.js` y `art-looks.js`:
- mujer de 41 años, valdoriana, delgada;
- ojeras profundas;
- pelo castaño oscuro recogido en un moño;
- cicatriz de quemadura en el antebrazo izquierdo, siempre tapada por la manga (**no se ve**);
- ropa: pijama sanitario verde azulado (#6f8f93) bajo un suéter de lana de hombre, dos tallas más grande, gris pardo (#6b6357); pantalón azul pizarra oscuro (#3d4a52);
- carácter: competente, reservada, protectora, culpable. Habla bajo; mirada vigilante.

El color de ojos (castaño) es una elección gráfica, no un dato narrativo.

**Hoja de modelo:**
> [ESTILO] Hoja de modelo de personaje sobre fondo gris claro liso: Irene, mujer de 41 años,
> delgada, cansada, con ojeras profundas, pelo castaño oscuro recogido en un moño desordenado con
> mechones sueltos, ojos castaños, rostro anguloso y serio. Lleva un suéter de lana de hombre gris
> pardo, dos tallas más grande, con las mangas largas que le cubren los antebrazos; debajo asoma el
> cuello en V de un pijama sanitario verde azulado, y lleva pantalón sanitario azul pizarra
> oscuro y zapatos cómodos gastados. Incluye: cabeza de frente, en 3/4 y de perfil; cuerpo entero
> de frente y en 3/4, de pie, relajado. Proporciones realistas, unas 7,5 cabezas de altura.

**Retrato:**
> [ESTILO] Usa la hoja de modelo adjunta: es la misma mujer, con la misma cara y la misma ropa.
> Retrato de busto en 3/4 de Irene, girada ligeramente a la izquierda, con la mirada a cámara,
> expresión contenida y alerta. Fondo oscuro neutro y casi liso. Encuadre 4:5, con la cabeza en el
> tercio superior y los hombros incluidos.

**Expresiones** (mismo prompt que el retrato, cambiando solo la última frase):
- neutral: «Expresión neutra, cansada, sin emoción marcada».
- preocupada: «Expresión de preocupación: cejas alzadas por dentro, labios apretados, mirada esquiva».
- enojada: «Expresión de enojo contenido: ceño fruncido, mandíbula tensa, mirada dura a cámara».
- cansada: «Agotamiento: párpados caídos, ojeras más marcadas, boca entreabierta, cabeza algo inclinada».

**Figura:**
> [ESTILO] Usa la hoja de modelo adjunta: es la misma mujer, con la misma cara y la misma ropa. Irene de
> cuerpo entero en 3/4 mirando hacia la izquierda, de pie, en postura natural: el peso sobre una
> pierna y los brazos relajados, con una mano metida en la manga del suéter. Los pies están completos y
> apoyados. Anatomía natural, sin rigidez. Fondo gris plano #808080, sin sombras proyectadas ni
> suelo. La figura ocupa el 90 % de la altura.

## 5. Tomasz Wójcik
Rasgos tomados de `data.js` y `art-looks.js`:
- hombre de 58 años, polaco, de Katowice;
- corpulento;
- calvo, con el pelo gris en los laterales; barba gris; arrugas marcadas;
- una mano con dos dedos menos (**los datos no dicen cuál**: pendiente de decisión);
- ropa: mono de trabajo verde oliva (#46523a) y chaleco reflectante descolorido; botas oscuras;
- carácter: paciente, testarudo, leal, bromista; ingeniero eléctrico de mina.

El color de ojos (gris azulado) es una elección gráfica.

**Hoja de modelo:**
> [ESTILO] Hoja de modelo de personaje sobre fondo gris claro liso: Tomasz, hombre polaco de 58 años,
> corpulento y fuerte, con barriga y espaldas anchas. Calvo en la coronilla, con el pelo gris corto
> en los laterales; barba gris espesa y recortada; arrugas marcadas, ojos gris azulado y nariz
> ancha. Gesto paciente con un punto de humor. Lleva un mono de trabajo verde oliva gastado y
> manchado de grasa y, encima, un chaleco reflectante amarillo muy descolorido, con las bandas
> reflectantes sucias, y botas de trabajo oscuras. A la mano [IZQUIERDA/DERECHA] le faltan el
> anular y el meñique, con muñones antiguos y curados. Incluye: cabeza de frente, en 3/4 y de
> perfil; cuerpo entero de frente y en 3/4, de pie. Proporciones realistas, unas 7 cabezas de altura.

**Retrato, expresiones y figura:** se usan las mismas frases que con Irene, cambiando el nombre.
- Postura de la figura: «de pie, con una mano apoyada en la cadera y la otra relajada, el peso repartido; la mano a la que le faltan dedos es visible».
- Expresión del retrato: «mirada tranquila y algo socarrona».
