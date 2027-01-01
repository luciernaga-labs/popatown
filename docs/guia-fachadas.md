# Guía de fachadas

Cómo hacer una cuadra de Popayán con la calidad del Parque Caldas. La meta: que alguien de la ciudad reconozca cada casa y que ninguna se confunda con la vecina.

Una fachada es una **receta**: datos, no dibujo. Va en `paquetes/popayan/src/fachadas/` y el motor (`core`) la convierte en muros. Para hacer una cuadra no se toca `core`.

## Antes de empezar

- El contrato de los detalles está en `paquetes/core/src/ciudad/contrato/edificio.ts`, desde `Frente` hasta `Fachada`. Es lo único del motor que hay que leer.
- `pnpm dev` abre la ciudad. `pnpm revisar` revisa todo.
- `pnpm fachadas` mide edificios, compara mallas y toma capturas. Sin nada más, muestra sus órdenes. Las fotos piden Chrome y el juego abierto. `JUEGO` es la dirección que muestra `pnpm dev`; si Chrome no está en su sitio de siempre, se indica con `CHROME`.

## 1. Encontrar los edificios

```bash
pnpm fachadas cerca -76.60684,2.44194 15
```

Lista los edificios cercanos a esa longitud y latitud. Luego, para cada uno:

```bash
pnpm fachadas medir conjunto-9900488
```

Da la altura, los triángulos y el largo de cada frente, con sus puntas de izquierda a derecha **vistas desde la calle**. Los largos salen del mapa y son la escala de todo lo demás. Si un muro está quebrado salen varios tramos; los detalles se miden en el más largo, que viene señalado.

Solo llevan receta los frentes que dan a la calle. Si el contorno no coincide con las fotos, se corrige con `contorno` en la receta y un comentario que diga por qué. Pasa cuando el mapa mete dos casas en una o dibuja mal una esquina.

Cada frente va en el muro más largo de su rumbo. Si la casa tiene otro muro que mira igual, por ejemplo el de un ala, `muro` dice en cuál va: se cuentan desde 0, de derecha a izquierda, como los lista `medir`.

## 2. Buscar fotos

| Fuente | Para qué sirve |
|---|---|
| [Mapillary](https://www.mapillary.com/app/) | Recorrer la cuadra. Varias fotos seguidas de la misma casa permiten medir. |
| [Wikimedia Commons](https://commons.wikimedia.org) | Fotos nítidas de edificios conocidos, casi de frente. |

- No se usan Google Maps, Street View ni Google Earth.
- Las fotos se miran en su página. No se descargan ni entran al repositorio.
- Se busca una foto de frente para contar y medir, una de lado para ver qué sale y qué se hunde, y una de cerca para los materiales.
- Se anota el año. Si dos fotos se contradicen, manda la más reciente, salvo que muestre una obra o un arreglo pasajero.
- En Mapillary la foto puede quedar bajo un velo blanco mientras carga: hay que esperar antes de juzgar colores.

**Cómo se citan.** Autor y año, en el comentario que abre el archivo de la cuadra. En `CREDITOS.md` van autor, año, enlace y licencia, también si solo se usó para medir.

## 3. Sacar medidas

Todo va en metros. `en` es la distancia al **centro** del frente, positiva a la derecha de quien mira. Es más fácil medir desde la punta izquierda: `desdeLaIzquierda` hace la cuenta.

**Foto de frente.** Se mide en píxeles el largo del muro y se compara con el del mapa. Si el muro mide 14,6 m y ocupa 730 píxeles, cada metro son 50. La misma escala sirve para las alturas que están en el plano del muro. La receta puede hacer la cuenta:

```ts
desdeLaIzquierda(14.6, [275, 605].map((pixel) => (pixel * 14.6) / 730));
```

**Foto de lado.** Lo lejano se encoge, así que una regla de tres falla. Hacen falta tres puntos conocidos del mismo muro, por ejemplo sus dos puntas y el lindero con la casa siguiente. Con la posición `x` de cada uno en la foto y su distancia real `d`, se despejan `a`, `b` y `c` de:

```text
d = (a·x + b) / (c·x + 1)
```

Con esos tres números, cualquier otra `x` a la misma altura da su distancia. Vale la pena repetirlo con otra foto: si no coinciden en menos de 0,5 m, el dato es estimado.

**Comprobar.** Una puerta de casa mide entre 2,2 y 2,8 m y una persona, cerca de 1,65 m. Si no cuadra, la escala está mal.

**Lo que más importa, en orden:** cantidad y puesto de balcones y puertas, altura del alero, portadas y esquinas, colores, adornos.

## 4. Escribir la receta

El ejemplo es `casaDeDosBalcones`, en `fachadas/occidente.ts`: 14,6 m, dos balcones y cinco vanos abajo. `medir` redondea a 14,7: esos centímetros no se notan, salvo que un detalle toque la orilla.

**Paso 0. El punto de partida.** `pnpm fachadas guardar` guarda las mallas de hoy. Después de cada cambio, `pnpm fachadas comparar` muestra qué edificios cambiaron: solo deben salir los que se querían tocar.

**Paso 1. El archivo.** Uno por cuadra o costado. Arriba van las fuentes y el error de las medidas.

```ts
// Costado occidental: fotos de alejo1595 (2016) y kaxtillo (2015).
// Los puestos se midieron desde el extremo sur de cada casa, con ±0,7 m.
const enDosBalcones = (puestos: readonly number[]) => desdeLaIzquierda(14.6, puestos);
```

**Paso 2. El volumen.** Altura del alero, blanco del muro y tono de la teja. Se mira ya en el juego: si la silueta está mal, los detalles no la salvan.

```ts
export const casaDeDosBalcones: Receta = casona(
  8.5,
  { muro: 0xebe7de, techo: 0x6f4c3e },
  { oriente: [] },
);
```

**Paso 3. Los ejes.** Dentro de `oriente`, la franja, los balcones y las puertas. Aquí se compara el ritmo con la foto.

```ts
franja(4.03, 0.2, 0.07),
...balcones(enDosBalcones([5.5, 12.1])),
puertas(enDosBalcones([1.9]), 1.3),
puertas(enDosBalcones([5.5, 12.1])),
```

`balcones` y `portada` devuelven varios detalles y por eso llevan `...`. Las demás piezas devuelven uno. Todas reciben una lista de puestos, menos `portada`, que recibe un solo número.

**Paso 4. Lo que la hace única.** En esta casa son los peldaños, la reja de una puerta, el nicho y la vitrina.

```ts
peldanos(enDosBalcones([1.9, 5.5])),
rejas(enDosBalcones([12.1]), 0, 2.7, 1.2),
// Nicho pequeño y alto. Su tamaño es estimado.
{ tipo: 'vano', en: enDosBalcones([3.7]), ancho: 0.9, base: 2.1, alto: 0.4, fondo: 0.2 },
ventanas(enDosBalcones([8.1]), 0.7, 1.9, 1.3),
```

**Paso 5. Los adornos.** Bajantes, faroles y matas, solo donde se ven. Esta casa solo tiene bajantes; las otras dos líneas muestran cómo se escriben.

```ts
bajantes(enDosBalcones([1.6, 8.8]), 8.5),
faroles(enDosBalcones([3.7]), 2.9),
matas(enDosBalcones([5.5]), 5.4, { ancho: 1.35, caida: 0.55, flores: 0xc23a34 }),
```

El 5,4 de las matas es el pasamanos: el piso del balcón, 4,4, más 1 m de baranda.

**Paso 6. Conectarla.** `fachadas/parque-caldas.ts` junta las recetas del parque por `id`. Una casa del parque se agrega ahí. Una cuadra nueva hace su propia lista y se suma en `cuadras`, en `fachadas/cuadras.ts`:

```ts
export const cuadras = [parqueCaldas, calle3, calleNueva];
```

Un edificio va en una sola cuadra: si está en dos, el juego no abre y la prueba dice cuál es.

**Paso 7. El tope.** Cada edificio tiene 1.500 triángulos sin anotar nada. Si necesita más, y ya se acordó, su límite va en `topes`, en el mismo archivo.

## 5. Qué pieza usar

| Pieza | Cuándo |
|---|---|
| `casona(altura, colores, frentes)` | Casa de muro liso y teja, con uno o varios frentes. Es el punto de partida. |
| `desdeLaIzquierda(largo, puestos)` | Puestos medidos desde la punta izquierda. |
| `parejos(largo, cantidad)`, `entre(ejes, indices)` | Puestos repartidos por igual, o en medio de dos ejes. |
| `balcones(en, { ... })` | Puerta alta de 1,05 × 2,4 m con su balcón de hierro. Con `marco` lleva moldura con orejas. |
| `barandas(en, ancho, base, alto, vuelo)` | Solo el hierro, cuando la puerta es distinta o hay una galería. |
| `puertas(en, ancho = 1.2, color)` | Puerta hundida de 2,7 m de alto. |
| `ventanas(en, base, alto, ancho = 1, color)` | Ventana hundida. |
| `rejas(en, base, alto, ancho = 1)` | Barrotes rectos. Va aparte, con las medidas de su ventana. Para una reja de rombos, una `baranda` con `material: 'rombos'` dentro del vano, como en `ventanasConRombos` de `norte.ts`; cuesta 40 triángulos por ventana. Para un balcón con reja de óvalos, `balcones` con `ovalos: true`; cuesta unos 80 triángulos más por balcón. |
| `franja(base = 4.03, alto = 0.25, vuelo = 0.1)` | Moldura entre los dos pisos. |
| `peldanos(en, ancho = 1.5)`, `orejas(en, base, ancho, marco)` | Escalón de una puerta y remate de un marco. |
| `portada(en, piso = 0)` | Puerta principal con pilastras y cornisa de piedra. `piso` es la altura de la grada, si hay. |
| `relieve(en, ancho, base, alto, vuelo, color)`, `zocalo(color, alto = 0.9)` | Un bloque recto que sale del muro, y la franja al pie de todo el frente. |
| `canal(largo, altura, color)` | El canal que bordea el alero. |
| `conMarco(en, { ... })`, `balconesConMarco(en, { ... })` | Puerta, ventana o balcón con marco de color o de piedra, sin orejas. |
| `deRejaSalida(en)` | Ventana de reja con cornisa de madera encima. |
| `portadaDeArco(en, { ... })`, `pinaculos(en, base)` | Portada de arco entre dos pilastras, y los pináculos de su cornisa. |
| `sobreLaCalle(occidente, oriente)`, `asomar(contorno)` | Para `cuerpos`: puntos en metros sobre la calle, y 6 mm más por lado para que no se cruce con el muro de atrás. |
| `faroles(en, base, alto = 0.6)` | Farol sobre brazo de hierro. |
| `bajantes(en, alero, hasta = 4.3)` | Tubo desde el alero hasta la franja. |
| `matas(en, pasamanos, { ancho, caida, flores })` | Mata que cuelga por fuera de la baranda. |
| `materas(en, pasamanos, flores)` | Matera pequeña sobre la baranda. |
| `maceteros(en, piso, flores)` | Macetero de barro en el piso del balcón, detrás de la reja. |
| `desagues(en, alero)` | Tubo corto que sale del canal y se mete en el muro, sin bajante. |
| `banderas(en, piso, bandera, asta)` | Bandera caída en un asta de balcón. Solo donde una foto la muestre. `COLOMBIA` y `CAUCA` ya traen sus franjas y sus cortes. El viento la mueve sola: sus láminas llevan `alViento` y van cosidas por el primer punto de cada fila. |
| `balconEsquinero({ ... })` | Balcón que dobla la esquina. Solo por la **derecha** del frente donde se pone: si dobla por la izquierda, se escribe en el otro frente. Con `tejadillo` lleva pies derechos y calado; con `equis`, una franja de equis bajo el pasamanos. |
| `escudos`, `estatua` | Escudo sin talla y figura genérica con un brazo en alto. |
| Un letrero | El nombre de un local, en letras sobre el muro. Ver «Letreros». |

De `casona` a `portada` están en `casona.ts`; de `relieve` a `asomar`, en `piezas.ts`; `balconEsquinero`, en `balcon-esquinero.ts`; las demás, en `adornos.ts`.

- Las medidas que ya traen son las del parque, con alero a 8,5 m y balcón a 4,4 m. Si el piso del balcón cambia, cambian con él la franja, las matas y el `hasta` de las bajantes.
- Lo que no cubra una pieza se escribe con un detalle suelto. Solo se crea una pieza nueva cuando dos casas la necesitan.
- Un edificio con torre, alas o varias alturas usa `cuerpos`. Ejemplos: `torreon.ts` y `torre.ts`.
- Los pisos repartidos con `pisos` sirven para una casa sin fotos buenas. Con fotos, cada vano lleva su puesto.

### Letreros

Cada local tiene su función en `fachadas/letreros.ts` y la casa solo dice dónde va. `en` es el centro del texto, `base` el pie de las letras, `alto` el de una mayúscula y `ancho` lo más que ocupa. Si el texto no cabe, se achica sin deformarse. Dos renglones son dos letreros. Si el local tiene placa, es un `relieve` y las letras llevan en `separacion` lo que ella sale: así arma `placa` las de Juan Valdez, Acertemos y Sudameris. Los textos cortos comparten renglón en la imagen: cabe uno más mientras ella no pase de 1.024 px de alto.

- Van los locales de hoy, confirmados. Las fotos viejas dan una pista del diseño, no del nombre. Sin confirmar, el muro queda liso.
- Solo el nombre y su color, con la misma letra corriente para todos. Sin logo, emblema, promociones ni una letra que imite la de la marca.
- Tamaño, puesto y color salen de la foto. Sin foto, letras de 0,25 a 0,35 m, y se marca como estimado.
- No tapa vanos ni molduras: la prueba lo revisa en los vanos con puesto propio. Los de `pisos` se miran a ojo.
- La marca se agrega en `CREDITOS.md`.

No suman triángulos al edificio: todos los de la ciudad van en una sola llamada de dibujo, con dos triángulos cada uno.

## 6. Colores

El motor oscurece y satura los tonos medios: un color copiado de la foto sale mal. Se pone una primera base, se toma una captura y se compara con la foto en la misma luz. Primero el muro, que sirve de referencia, y después lo demás. Con ±10 por canal es suficiente.

Los blancos de casas vecinas cambian muy poco, no más de 4 % de claridad. La piedra, el portón y la carpintería oscura ya están ajustados en `casona.ts`. La teja, el hierro y las flores que más se repiten están en `colores.ts`.

**Los vidrios.** Para que el vidrio refleje el cielo, su edificio y su color van en `fachadas/vidrios.ts`. Todo lo que tenga ese color en ese edificio reflejará, así que las hojas de madera necesitan otro tono.

**El desgaste.** Los muros claros llevan solos manchas de cal y humedad al pie; no se pintan en la receta. Puertas, rejas y piedra oscura quedan limpias. Un edificio más gastado o más cuidado que los demás lleva su número en `fachadas/desgaste.ts`: 1 es lo normal, 0,6 un edificio cuidado y 1,3 uno descuidado. El color y la fuerza de toda la ciudad están en `estilo.desgaste`, en `src/index.ts`.

Sin una captura para comparar, se parte de los colores de una casa vecina y se marcan como estimados.

## 7. Triángulos

- Casa: **1.500**. Edificio principal: **3.000**. Un caso mayor se acuerda antes: la Gobernación llega a 4.500 porque tiene dos frentes largos, y la esquina de la carrera 7 con la calle 4, a 2.400 porque tiene cuatro pisos y dos frentes.
- Lo que más pesa son los barrotes, las matas con flores y los vanos hundidos.
- Si no cabe, se recorta en el frente que se ve de lejos, nunca en el principal.
- Los adornos van en la malla del edificio y no suman llamadas de dibujo.
- Tocar una pieza compartida cambia todas las casas que la usan: `comparar` dice cuáles.

## 8. Revisar

```bash
JUEGO=http://localhost:5173 pnpm fachadas fotos conjunto-9900488 oriente .cache/capturas 14
```

Toma cuatro vistas, en computador y en celular, y git no las guarda. El último número son los metros al muro: menos que el ancho de la calle, para no quedar dentro de la casa de enfrente.

**De lejos (`frente` y `aire`)**
- La cantidad de balcones y puertas es la de la foto.
- Se distingue de las vecinas sin leer nada.
- El alero sube o baja frente al de al lado igual que en la foto.
- El techo no tapa adornos ni se le asoma nada.

**De cerca (`cerca` y `sesgo`).** El juego se camina, con los ojos a 1,65 m: esta es la vista que más se ve.
- Puertas a ras del piso, sin flotar ni enterrarse. Con grada, la puerta arranca en ella.
- Rejas y barandas pegadas a lo que sostienen.
- Ningún vano se monta sobre otro ni sobre una bajante.
- Los marcos se separan del muro también a la sombra.
- Las esquinas cierran: franja y zócalo doblan hacia el otro frente.
- Se puede caminar junto al muro. Estorban las columnas y lo que salga más de 30 cm entre los 40 cm y los 2 m de alto; un vano de 1 m de hondo o más es un portal y se puede entrar.

Al final, `pnpm revisar`. Falla si dos edificios se cruzan, si se pasa un tope o si un detalle se sale por los lados del muro. No mira la altura, las siluetas ni los vanos montados: eso queda a ojo.

## 9. Marcar lo estimado

- **Visto:** se ve en una foto citada.
- **Medido:** calculado, con su error.
- **Estimado:** deducido. Lleva un comentario junto al dato que lo diga, y por qué si no es obvio.

```ts
// Se ven ocho balcones y una puerta color ladrillo; los puestos y las otras puertas son estimados.
```

Si algo no se ve, se deja el muro liso o se marca como estimado. No se inventan adornos, nombres ni letreros. Un letrero solo va si el local está confirmado, y sin copiar logos.

**Los lados sin receta.** Si un lado da a la calle y no tiene receta, el juego le pone solo puertas y ventanas **estimadas**, con las reglas de `fachadas/estimadas.ts`. Al hacerle su receta, desaparecen. Si en las fotos ese lado no tiene vanos, o es de una iglesia o una tapia, va en `fachadas/ciegos.ts` y queda liso.

## 10. Errores que ya cometimos

| Error | Qué hacer |
|---|---|
| Repartir los balcones por igual y que todas las casas se parezcan | Medir cada puesto: los espacios vacíos también identifican una casa |
| Leer mal la silueta y corregir detalles encima | Cerrar volumen y altura antes de poner detalles |
| Copiar el color de la foto: piedra negra y madera mostaza | Ajustar con capturas |
| Marco del mismo blanco que el muro: no se ve | Bajar un poco el muro, no subir el marco |
| Matas con forma de farol | Más anchas que altas, con la orilla dispareja y flores repartidas |
| Bajantes que atraviesan la teja | Mirarlas desde el aire |
| Una puerta pegada en una esquina cortada, tapada por el muro | Separarla unos centímetros |
| Gradas repetidas en la receta y en el suelo | Las gradas de la calle van en `src/suelo`; la receta solo parte de esa altura |
| Redondos con muchos lados que gastan el tope | De tres a cinco lados bastan en lo pequeño |
| Reemplazar un texto en todo el archivo y cambiar otra casa | Comparar mallas después de cada cambio |

## Lista para entregar

- [ ] Cada casa se distingue de sus vecinas.
- [ ] Fuentes en el archivo y en `CREDITOS.md`.
- [ ] Lo estimado está marcado.
- [ ] Topes en la prueba y `pnpm revisar` sin fallos.
- [ ] Capturas de lejos y de cerca, en computador y celular.
- [ ] Lista de lo que quedó pendiente.

Si varias personas trabajan a la vez, cada una toma una cuadra y su propio archivo. Las piezas compartidas las cambia una sola persona por turno.
