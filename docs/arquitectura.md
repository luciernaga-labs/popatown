# Arquitectura

```text
apps/juego ──▶ paquetes/popayan ──▶ paquetes/core
     └──────────────────────────────────▲
```

| Carpeta | Qué hace | Qué no hace |
|---|---|---|
| `paquetes/core` | Motor: mapa, reglas y dibujo de cualquier ciudad | Conocer una ciudad concreta |
| `paquetes/popayan` | Datos, colores y lugares de Popayán | Dibujar o tener lógica del motor |
| `apps/juego` | Junta el motor con la ciudad y muestra la página | Guardar datos o reglas |

## Cómo se conectan

El core recibe una `Ciudad`, definida en `paquetes/core/src/ciudad/contrato.ts`. Son solo datos: origen, estilo, luz, viento, humo, terreno, edificios, vías, suelos y sus dibujos, árboles, modelos y objetos, negocios, vehículos y tráfico, gente, animales, paseo y créditos. Otra ciudad sería otro paquete que entrega ese mismo objeto, sin tocar el core.

El core tiene dos entradas:

- `@popatown/core`: lógica pura. Corre en Node y se prueba sin navegador. Publica solo lo que se usa afuera, también en las pruebas, y los tipos del contrato.
- `@popatown/core/escena`: lo que dibuja, con Three.js. Es lo único que puede usarlo.

Dentro del core cada carpeta usa solo las que tiene permitidas. La lista está en `herramientas/fronteras.test.ts`.

## Decisiones

### Datos y fronteras

- **Las fronteras se prueban.** `herramientas/fronteras.test.ts` falla si un paquete importa lo que no debe o si el core menciona a Popayán.
- **El dato real manda.** La altura de un edificio sale de su `altura`, luego de sus `pisos` y solo al final del estilo de la ciudad.
- **Una receta por edificio.** Lo que se ve en las fotos va en `paquetes/popayan/src/fachadas/`, aparte de los datos de OpenStreetMap, para poder bajarlos de nuevo sin perder nada. Cómo se hace una está en la [guía de fachadas](guia-fachadas.md).
- **El origen del mapa es fijo.** No depende de dónde aparece el jugador.
- **Cada decisión al azar tiene su propia secuencia.** `crearAzar(semilla, uso, id)`: agregar una no cambia las demás.

### Edificios

- **Un edificio puede tener varios cuerpos.** Los que nacen del piso recortan al edificio y los que tienen `desde` van montados encima. Así ninguno se mete dentro de otro.
- **Los detalles se miden desde el centro del muro.** Positivo es a la derecha de quien mira. `paquetes/popayan/src/fachadas.test.ts` revisa que ninguno se salga, que los edificios con receta no se encimen y que no pasen su tope de triángulos.
- **Un vano hondo corta el muro.** Con `fondo` se hunde y puede llevar otros detalles `dentro`: así se hace un portal. Con `abierto` se ve el otro lado y se dibuja el cuarto por dentro. Sin ninguno de los dos va a ras, que cuesta menos.
- **Cada borde del techo levanta un agua.** `core/src/edificio/aguas.ts` sube un plano desde cada borde del alero y en cada punto gana el más bajo. Lo que queda a más de 4,8 m del muro es cima plana. `paquetes/popayan/src/techos.test.ts` revisa pendiente, continuidad, cobertura y muros en todos los edificios reales.
- **Los edificios van por cuadros de 75 m.** Three.js solo descarta mallas enteras: con una sola, toda la ciudad se dibujaría en cada cuadro y en cada sombra. `core/src/escena/edificios.ts` pone cada edificio entero en el cuadro donde cae su centro, y todos comparten un material.
- **Los adornos de fachada van en la malla del edificio.** Un farol de pared o una estatua se arma con las mismas piezas de los objetos, pero se copia en el muro y no suma llamadas. Por eso `edificio` puede usar `objetos`, y no al revés.
- **Lo que nadie ha diseñado se estima.** `core/src/estimadas` les pone puertas, ventanas y balcones a los muros que dan a la calle y no tienen receta. Las reglas vienen de la ciudad (`Ciudad.fachadasEstimadas`), y el id de cada edificio decide el resultado: siempre sale el mismo. Cada frente queda marcado como `estimado`. No es la fachada real, y desaparece cuando ese lado recibe su receta. Lo diseñado nunca se toca, y un lado de `ciegos` queda liso.
- **Un vano estimado va a ras del muro y sin cantos** (`soloCara`). Son miles: hundirlos obliga a recortar el muro, y los cantos pesan más que la ventana.
- **Cada casa se estima al levantar su cuadro.** Quien entra solo espera por las que ve; las demás se arman con la ciudad ya en la pantalla, de a pocas, antes de que la escena oiga las teclas.

### Suelo y terreno

- **El suelo se reparte, no se apila.** `core/src/suelo` recorta calles, andenes, piedra y pasto para que ninguna parte se monte sobre otra: así no parpadean. El andén va a ras del terreno, la calzada 15 cm más abajo y el bordillo cierra la diferencia. Todo el suelo es una sola malla.
- **El terreno es un dato y todo se apoya en él.** `Ciudad.terreno` es una cuadrícula de alturas en metros sobre el origen, y sin ella todo es plano. `core/src/suelo/relieve.ts` responde a qué altura queda cualquier punto y nadie más lo calcula: así nada se hunde ni flota. `core/src/edificio/apoyo.ts` para cada casa en su calle y baja sus muros hasta el piso. En Popayán el parque es plano, las calles suben y bajan hacia el oriente, y las que van al río Molino bajan hacia el norte; las alturas están en `paquetes/popayan/src/terreno.ts`.
- **Las lomas del fondo se alejan con el mapa.** `paquetes/popayan/src/objetos/humilladero.ts` las aleja y las agranda por igual, según hasta dónde deje caminar `Paseo.limite`: desde el parque se ven idénticas y desde los bordes nunca quedan encima. `Objeto.escala` agranda la copia y le quita neblina en la misma medida, sin otra llamada de dibujo.
- **En el suelo hay un orden.** Primero van las zonas con `nivel` propio y las calles. A ras de piso, un piso duro gana sobre un sendero y un sendero gana sobre el pasto o la tierra. Si dos zonas empatan, se ve la que va después en la lista. Una calle se abre paso por una zona de andén, pero no por las demás.
- **Las calles se abren recortando las casas.** Los contornos de OpenStreetMap dejan algunas calles muy angostas. `core/src/suelo/abrir-calles.ts` les quita lo que se mete en el ancho de muro a muro, antes de dibujar: así muros, techos, choques y suelo leen lo mismo. Las del parque no se tocan, porque sus detalles se midieron sobre el muro que ya tenían; `paquetes/popayan/src/frentes.test.ts` revisa que ningún frente con receta se mueva.
- **Las calles van rectas de esquina a esquina.** `core/src/suelo/enderezar.ts` junta en un solo punto las puntas que OpenStreetMap trae corridas, quita los quiebres que no son curvas, corre el eje hasta quedar entre los muros y deja un solo ancho por cuadra, el pedido o el que quepa. Las casas no se mueven. Donde ellas dan un salto de una cuadra a la otra, cada cuadra va por su centro y la calle se corre dentro del cruce: el trazado lleva un punto más, la boca, a 5 m de la esquina. Si el ancho cambia a mitad de una vía, la parte en `id`, `id/2`, `id/3`. Las curvas de verdad están en la lista de `paquetes/popayan/src/suelo/rectas.test.ts`, que falla si aparece un quiebre, un empalme corrido o un escalón de bordillo nuevo.
- **Los andenes se miden, no se suponen.** `pnpm calles` recorre las calles metro a metro sobre el piso que se dibuja y las ordena de la peor a la mejor. `paquetes/popayan/src/suelo/continuas.test.ts` usa lo mismo y falla si en el centro queda un andén de menos de medio metro, un diente en el bordillo o una calle que no sigue derecho. Cada excepción lleva su motivo.
- **El bordillo dobla redondo.** `repartir.ts` curva las esquinas y cierra poco a poco una calle que se angosta. Donde una casa llega hasta la esquina, queda recta.
- **Entre la calle y las casas no queda piso pelado.** El andén llega hasta el muro si la casa está retirada menos de 10 m. Lo que mide más de 12 m de ancho es un lote y lleva lo que diga `Ciudad.baldios`: en Popayán, césped hasta el horizonte. Los patios quedan como están.
- **Lo elevado lleva su color hasta el piso.** Un suelo puede traer su `color`; si está elevado, sus costados usan el mismo. Sin `color` usa el de su superficie, y los costados el del bordillo.
- **El Parque Caldas sale de un trazado propio.** `paquetes/popayan/datos/parque-caldas.json` tiene las formas y `paquetes/popayan/src/suelo/parque-caldas.ts` les pone altura y color. Las demás zonas y correcciones vistas en fotos van en esa misma carpeta, aparte de los datos descargados.
- **El dibujo del piso es un dato y lo pinta el core.** La ciudad dice qué piezas lleva, de qué medida y por dónde corre el camino. El core las pinta al cargar en una sola textura, sin imágenes. Todo el suelo sigue en un material y una llamada.

### Caminar y chocar

- **Se entra caminando.** El primer cuadro ya es en primera persona, donde dice `Ciudad.paseo` y mirando hacia donde dice. `core/src/escena/paseo.ts` junta las teclas, las reglas y los ojos. Es igual en computador y en celular.
- **Cada dedo conserva su oficio.** `core/src/mandos/dedos.ts` reparte los toques: el que se apoya en la mitad izquierda lleva la palanca y otro mira, aunque crucen la pantalla. No sabe del navegador, así que se prueba en Node. `core/src/escena/entrada.ts` suma dedos, teclas y ratón en una misma `Orden`; la página dibuja la palanca.
- **Las flechas giran según el tiempo, no según los cuadros.** `core/src/mandos/giro.ts` suma el giro exacto de su arranque y su frenado, así que da lo mismo a 30, 60 o 120. Arranca más despacio de lo que frena, para que un toque corto sirva para corregir.
- **Las reglas no saben de teclas ni de cámara.** La entrada solo produce una `Orden`; `core/src/mundo` la convierte en pasos fijos de un sesentavo de segundo y la escena dibuja entre dos pasos. Así se llega al mismo sitio en un equipo lento o rápido, y las reglas se prueban en Node. `Mundo` son solo datos.
- **El monopatín es otra manera de moverse, no otro jugador.** La `Orden` dice si va montado y `Mundo` guarda su velocidad. `core/src/mundo/monopatin.ts` acelera, frena y dobla hacia donde se mira; los choques son los mismos de a pie, que avanzan de a 15 centímetros y por eso no dejan atravesar nada a 9 metros por segundo. Se dibuja en dos llamadas, solo mientras se usa, y se compara en profundidad como si estuviera pegado a los ojos: así el manubrio no se mete en los muros.
- **Se mira hacia un lado y se camina hacia otro.** `Orden.rumbo` es la mirada y `Jugador.rumbo` el cuerpo. En primera persona da igual, pero una cámara por detrás los necesita separados.
- **Los choques son propios y en planta.** El jugador es un círculo de 35 cm que resbala contra líneas y círculos (`core/src/choques`). Avanza de a 15 cm, así que no atraviesa un muro. Las líneas salen de los edificios, con sus portales abiertos y sus patios; los círculos, de columnas, objetos, troncos y gente quieta. No hace falta un motor de física.
- **Se sube hasta 40 cm.** El bordillo más alto del parque mide 35. Un piso más alto se vuelve muro. Los choques no miran la altura: los ojos la siguen con suavidad (`core/src/camara/ojos.ts`).

### Árboles, objetos y negocios

- **Cada árbol crece de su `id`.** La ciudad entrega sitio, medidas y especie; `core/src/objetos` levanta la madera y las hojas con cinco formas generales. El mismo `id` da siempre el mismo árbol.
- **Los árboles se ralean con la distancia.** No hay una versión de cerca y otra de lejos: al alejarse, cada uno muestra menos hojas y más grandes, sin saltos. `core/src/objetos/detalle.ts` reparte un tope de triángulos entre todos. La sombra sale siempre del árbol completo, así que no depende de la cámara.
- **Las hojas se encogen cerca de la cara.** Lo hace el sombreador de `core/src/escena/arboles.ts` a menos de un metro. Los árboles bajitos se rodean por fuera de sus ramas gruesas.
- **Un objeto es un modelo puesto en un sitio.** La ciudad arma cada `Modelo` con cajas, tornos, tubos y láminas de color, y lo repite con una lista de `Objeto`. `core/src/objetos/modelo.ts` lo vuelve malla sin saber si es una banca o un monumento. El objeto toma solo la altura del piso que tiene debajo.
- **Todos los objetos se pintan en una llamada.** `core/src/escena/objetos.ts` los junta en un `BatchedMesh`, con un material y el color en los vértices. Así agregar un tipo de banca no suma llamadas.
- **Los objetos tienen versiones más simples.** Cada modelo dice desde qué distancia se usa cada una, y en celular empiezan más cerca. La sombra sale siempre de la segunda versión, así que no depende de la cámara. `paquetes/popayan/src/objetos.test.ts` revisa los topes de triángulos.
- **Un negocio llega y se va completo.** Los puestos y objetos que dicen el mismo `negocio` están solo entre las horas que da `Ciudad.negocios`: si no, no se ven ni estorban. Cuáles están abiertos se guarda en `Mundo.abiertos`, porque el que abre espera a que el jugador salga de su sitio; así nadie queda encerrado. La regla está en `core/src/negocios` y se prueba en Node. Sus choques van con los de los animales, así que nada se rehace al abrir. Quien camina rodea el sitio también cerrado.
- **La sombra de un negocio entra con el sol.** El mapa se rehace en la siguiente parada, cuando ese sol todavía no alumbra: aparece poco a poco y sin un cálculo de más.

### Gente

- **El lugar de cada persona sale del tiempo.** `core/src/gente` traza carriles por las calles peatonales y los senderos, y `dondeEsta` responde por cualquier segundo sin guardar nada. La misma semilla da siempre la misma gente.
- **Por los andenes va un solo carril.** `Gente.andenes` dice por qué calles, con cuánta gente y hasta dónde: baja parejo hasta que no queda nadie. Cada ruta sale de una cuadra y de un lado, así que nadie cruza la calzada, y sabe cuánto campo tiene para esquivar sin meterse al muro. Si la calle es peatonal, también hay carriles por el centro. Como en un solo carril nadie puede cruzarse, varios grupos comparten la ruta uno detrás de otro, al mismo paso.
- **La gente de los andenes está donde está quien juega.** `core/src/gente/andenes.ts` llena cada pedazo de cuadra cuando la cámara se acerca, a lo sumo uno por cuadro y siempre más lejos de lo que se alcanza a ver. `cercanos.ts` entrega solo la que camina cerca, con un cupo fijo. Agregar calles no alarga la carga ni el cuadro.
- **Un muro con dibujo se pinta con el piso.** `Ciudad.revestimientos` son caras sueltas, como el muro de un puente o la bóveda de un arco, que toman sus dibujos de `Ciudad.dibujos`. Van en la misma malla del suelo: no suman llamadas, pero sus triángulos se dibujan siempre, así que no son para cosas repetidas. No detienen a nadie: de eso se encargan los `apoyos` del puente o una zona con `cota`.
- **Por los puentes también cruza gente.** Sale sola de `Ciudad.puentes`: `Ruta.enPuente` dice que el piso es el del puente y no el terreno, y por eso no le estorba a quien pasa por debajo. `Andenes.senderos` agrega por dónde pasear donde no hay una vía, como una plaza.
- **Nadie aparece ni se va de golpe.** Entre 160 y 200 m cada persona se ve cada vez más chica, hasta nada. Una prueba camina una calle larga y lo revisa cuadro por cuadro.
- **Una calle más no cuesta más.** `core/src/gente/cercanos.ts` escoge a quienes están a menos de 200 m de la cámara, con un cupo de 60, y las mallas se reservan por ese cupo. Quien vuelve a entrar va donde le toca, porque su lugar sale del tiempo.
- **Quien camina esquiva al jugador, y no al revés.** Se aparta de su ruta solo en el dibujo, así que su paseo sigue saliendo del tiempo. Si aun así queda a menos de medio metro de la cámara, no se dibuja. El jugador no puede empujar a nadie.
- **La gente rodea los objetos.** Cada modelo trae los círculos que ocupa y las rutas los descuentan. Son varios y no uno: un solo círculo para una banca de 5,6 m cerraría media plaza.
- **Nadie que camina atraviesa a otro.** `poblar` pone a lo sumo una persona por carril y descarta los que cruzan uno ocupado. Quienes van juntos toman carriles vecinos y, si no caben, hacen dos filas; sus caminos miden lo mismo y van al mismo paso.
- **Los pies no resbalan.** `core/src/gente/andar.ts` fija cada pisada donde el cuerpo pasa por encima de ella y dobla la pierna para alcanzarla, también al devolverse. `core/src/escena/gente.ts` dibuja a todos con una malla por parte del cuerpo.
- **Los cuerpos cambian de forma y no solo de tamaño.** `core/src/gente/aspecto.ts` sortea la contextura, el peinado, la ropa, los zapatos, las gafas y la barba entre lo que permite cada personaje. El tronco se ensancha más que los brazos y las piernas; la barriga y las curvas son corrimientos que trae cada punto de la malla (`core/src/escena/arcilla.ts`).
- **Lo que alguien no lleva no se pinta.** Cada parte del cuerpo es una sola malla con todas sus opciones (peinados, gorra, morral, celular), y cada persona dice con un número cuáles se pone. Así hay mucha variedad sin gastar más llamadas. Los rasgos son un mismo juego para todos: nadie se parece a una persona real.
- **Solo los más cercanos tienen cara y manos con detalle.** Son hasta 20 a menos de 14 m en computador y hasta 12 a menos de 10 m en celular; los demás usan mallas sencillas. Qué pieza sigue a qué hueso, con qué color y para quién, está en las tablas de `core/src/escena/piezas.ts`.
- **Los puestos no gastan llamadas; un carrito que se mueve, sí.** Los carros quietos son objetos de la ciudad y se dibujan con los demás. Quien empuja uno (`Gente.ambulantes`) es un caminante más, con las manos en la manija; su carrito va en una malla aparte, una por cada modelo distinto. Las rutas de los demás rodean su camino y el círculo que barre al dar la vuelta.
- **Quien se queda en un sitio usa un solo mecanismo.** Vender, esperar, descansar o conversar es lo mismo para el core: alguien en un sitio, de pie o sentado. Sale de `Gente.puestos` o de los `asientos` de un modelo, que la semilla llena según `ocupacion`. El carrito o la silla es un objeto común. El oficio lo pone la ciudad con la ropa, el objeto y la `rutina`.
- **Las manos y los pies van a un punto.** `core/src/gente/quedarse.ts` dobla brazos y piernas para llegar a él. Por eso alguien alto y alguien bajito quedan bien en la misma silla. Si el asiento es alto, los pies van a un apoyo que trae el modelo.
- **Bailar tampoco.** `core/src/gente/bailar.ts` guarda cada figura como siete poses, una por golpe, y en el octavo todos vuelven a su lugar: por eso se encadenan en cualquier orden. La pose sale del segundo y del pulso, así que el grupo va igual sin que nadie lo dirija. La ciudad pone la formación, las figuras y el horario (`Gente.bailes`).
- **Conversar no necesita que nadie coordine.** El turno sale del segundo y del nombre del grupo (`core/src/gente/gesto.ts`): habla uno a la vez y los demás lo miran. Las manos siguen la rutina y la cabeza, la conversación.
- **Solo se calcula a la gente que se ve.** `core/src/escena/gente.ts` pone en las mallas a quienes entran en la cámara; a más de 25 m los mueve en uno de cada dos cuadros, y a más de 55 m, en uno de cada tres. Por eso el parque lleno cuesta parecido a uno casi vacío.
- **En celular salen hasta 140 caminantes.** Popayán tiene menos, así que salen todos. Si algún día no caben, se quedan por fuera grupos completos, siempre los mismos para cada semilla. Quienes están en un puesto o sentados salen todos.

### Animales

- **Los animales guardan un reloj y nada más.** `Mundo.animales` tiene por grupo cuánto llevan volando y a qué ritmo; con eso `core/src/animales` calcula dónde va cada uno. Si alguien vuelve a espantar a las palomas cuando bajan, el reloj se devuelve y no hay salto. Se guarda y se sigue después, como el resto del `Mundo`.
- **Las palomas se van antes de que uno llegue.** Se espantan a 3 m de su círculo y, si van en el aire, a 7: así tienen tiempo de devolverse. Primero dan un salto corto lejos de la persona y después viajan a la cornisa. Las pruebas corren hacia ellas desde 16 lados, y ninguna pasa a menos de un metro de los ojos. No bajan si hay alguien cerca.
- **Al perro no se le puede tocar.** Para el jugador es un estorbo más, de tres círculos, que cambia de sitio. El perro mira dónde va a estar en un momento: si ahí hay alguien, se detiene y espera. Nadie empuja a nadie. Quien camina por los andenes también rodea su círculo.
- **Cada perro es un `Pelaje`.** Trae talla, largo del pelo, cola, orejas, colores y arnés; `core/src/animales/pelaje.ts` lo arma y `perro.ts` mueve los huesos, los mismos para todos. Con un solo color sale el criollo de siempre. El que es `tranquilo` pasa casi todo el tiempo echado. Sirio y Francia están en `popayan/src/animales.ts`; el punto de Francia es una sola constante.
- **El que acompaña solo lee dónde va el jugador.** `core/src/animales/companero.ts` lo mueve después del jugador y guarda su estado en `Mundo.companero`. Va adelante y a un lado, para que se vea, y prefiere el andén; si ahí no cabe, pasa al otro lado o atrás. Usa el mismo radio y los mismos choques del jugador: si no llega derecho, sigue sus pasos, y por donde pasó uno pasa el otro. Nunca estorba, porque es él quien se quita, y se sienta cuando el jugador para. En monopatín corre al lado; a toda no alcanza y llega después. Si queda muy lejos o atascado, aparece detrás, pero solo si nadie lo mira. Es opcional: `Escena.acompanar` lo trae o lo manda a casa, y la página recuerda la elección en ese navegador.
- **En carro va con el jugador.** Si `Mundo.jugador.carro` existe, queda `subido`: no camina, no estorba y ningún carro le frena. Se dibuja con la cabeza por la `ventana` de su `Vehiculo`; si el vehículo no la trae, no se ve. Al bajarse, `bajar` busca un sitio cerca, sin muros ni carros y fuera de por donde pasan; si no hay, sigue adentro y lo intenta otra vez cuando el jugador camine. `core/src/mundo/compania.ts` le dice qué carros hay, los que andan y los parqueados.
- **Cada ave es una receta.** `Ciudad.aves` trae sus medidas, sus colores por parte del cuerpo, cómo aletea, a qué horas sale y qué hace. El core la arma con esas medidas (`core/src/animales/plumaje.ts`) y no sabe el nombre de ninguna especie. Para agregar otra basta con escribir su receta en `popayan/src/aves.ts`. Las que son muy pequeñas llevan un `aumento`, porque a su tamaño de verdad no se verían.
- **Unas cruzan el cielo y otras se posan.** `Mundo.aves` guarda de cada una un número y un reloj, negativo mientras espera. Con el número sale al azar todo lo demás. Las que cruzan pasan por el sitio más cercano a quien juega, dan unas vueltas y se van. Las que se posan recorren sus paradas en orden: salen de la copa de un árbol, se paran en unos faroles y se vuelven a esconder. Si alguien se acerca se van antes. Fuera de su horario ninguna sale, y las que están afuera vuelven a esconderse.
- **Una prueba revisa sus caminos.** Que las del cielo pasen por encima de todo techo y árbol, que las otras no atraviesen nada ni pasen cerca de los ojos de la gente, que se paren sobre algo y que la cola les cuelgue libre.
- **Las palomas todavía no son una receta.** Caminan, picotean y se espantan en grupo, y eso no lo hace ninguna de las otras. Las palomas con horario también suben a dormir a su cornisa.
- **Los animales se dibujan en dos llamadas.** Todas sus piezas, también las de las aves, van en un `BatchedMesh` y sus sombras, en manchas como las de la gente. La forma es del core (`core/src/escena/bichos.ts` y, la de los perros, `core/src/animales/pelaje.ts`); la ciudad pone cuántos, de qué color y dónde.

### Carros

- **Las calles forman una red.** `core/src/transito/red.ts` une las vías con `transito` en las esquinas y quita las que no llevan a ninguna parte. Las bocas no son esquinas: solo dicen por dónde va el centro de la calle. La red cubre todo el mapa y no se mueve con el jugador.
- **Los carros andan alrededor de quien juega.** Hay hasta 140 a menos de 215 m, y se dibujan todos. Al que se aleja, `transito/reparto.ts` le busca otro sitio detrás de un edificio o más allá de lo que se dibuja (`mapa/mirada.ts`), o en la punta de una calle que viene de fuera del mapa, creciendo desde cero: nadie aparece ni desaparece a la vista. Los nuevos prefieren rutas que pasen por las calles que se ven. Llenar todo el mapa lo trancaba, y casi nadie lo veía. Desde el aire, el centro es lo que mira la cámara.
- **Las filas largas no crecen.** Quien lleva rato quieto cuenta por varios al decidir si entra otro carro. Además, si nadie lo ve, se va a otro lado: así ningún trancón es para siempre.
- **Las motos de afán van por la izquierda.** Un vehículo que `adelanta` tiene su propio carril en las calles de un sentido de más de 5 m, y pasa al lado de la fila sin respetar la velocidad de la calle. Donde la calle se angosta o dobla, vuelve a la fila en un cruce.
- **En un cruce pasan a la vez los que no se estorban.** Los de una misma fila comparten el turno y quien lleva más tiempo esperando la corta. Solo entra quien cabe al otro lado; si se llena antes de llegar, lo devuelve. Las reglas están en `transito/turnos.ts`.
- **Quien no cabe en una calle llena coge por otra.** A los 8 segundos, `transito/desvio.ts` le cambia el resto de la ruta si por otra salida hay campo. Sin eso, cuatro cuadras llenas alrededor de una manzana se esperan en círculo. Mientras espera solo aparta su carril, y un empujón de centímetros no le borra el tiempo que lleva.
- **Los trancones se prueban con varias semillas.** Correr un muro un milímetro cambia toda la simulación. Las pruebas de `paquetes/popayan/src/trancones` simulan diez minutos en cinco sitios, tres veces cada uno: con otra semilla y con las calles corridas hasta 3 mm. Fallan si no se ve ninguno, si alguien espera más de 30 segundos o si dos se tocan.
- **Los semáforos son datos de la ciudad.** `Ciudad.semaforos` dice en qué calle manda cada uno y cuánto dura su verde. Con la luz cerrada nadie recibe turno, y quien ya lo tenía lo devuelve si alcanza a frenar sin afán. Los que comparten cruce se coordinan porque sus verdes no se juntan. Las luces van en la misma malla de los carros: no suman llamadas.
- **Todos los carros salen en tres llamadas:** carros, sombras y la luz de noche sobre el piso. Se mueven un paso sí y uno no, y al dibujar se interpola. Solo los cuatro más cercanos llevan todo el detalle.
- **Los carros frenan, no empujan.** `avanzarTrafico` recibe ante quiénes se frena: el jugador a pie, el carro que maneja y los que ha dejado por ahí, con todo su borde. No sabe de la gente que camina por los andenes.
- **Un carro nunca empuja al jugador.** `transito/esquivar.ts` solo le quita al paso lo que lo acerca al carro. Si lo empujara, podría meterlo en un muro. El carro frena, y si alguien se le atraviesa de golpe, se clava.
- **Los parqueados no son datos: se reparten.** `transito/parqueados.ts` los pone junto al bordillo, con la semilla del tráfico, donde quepan sin tocar los carriles. La ciudad solo dice cuáles y qué tan llenas están las calles (`Trafico.parqueados`). Como ya están fuera de los carriles, el tráfico no los mira hasta que alguien los mueve.
- **Manejar es otra manera de moverse, no otro jugador.** El carro sale de `Mundo.parqueados` y queda en `Jugador.carro`; `x`, `z` y `rumbo` siguen siendo los del jugador. Al bajarse vuelve a la lista donde quedó. `mundo/subirse.ts` decide a cuál se puede subir y busca un sitio libre para bajarse; si no hay, no se baja.
- **El carro no se sale de la calzada.** `choques/calzada.ts` le agrega a los choques de a pie el borde de la calzada. El anillo del parque, la subida de la Ermita y las calles peatonales son de piedra y no calzada, así que no hace falta nombrarlas. `mundo/manejo.ts` lo mira como cinco círculos: la trompa y la cola resbalan cada una por su lado, y si algún círculo no cabe, no avanza.
- **Quien maneja no atropella a nadie.** La gente se aparta del carro de punta a punta y él frena solo ante quien cruza la calzada. Si aun así alguien queda contra las latas, no se dibuja, como a quien queda en la cara al ir a pie.
- **La cámara va detrás del carro** (`camara/detras.ts`). Un muro la arrima de una y después se aleja despacio. Gira con el carro, y si nadie mira a otro lado vuelve a quedar atrás.
- **Los parqueados no suman llamadas.** Van en la misma malla del tráfico, los 72 más cercanos, y solo se vuelven a poner al andar un metro.

### Hora, luz y sombras

- **La hora es un dato de `Mundo`.** Avanza en `avanzar`, al ritmo que diga `Ciudad.luz.ritmo`, y puede ir más rápido en unas horas que en otras. Sol, sombras, cielo y nubes salen solo de ella: con la misma hora se ve siempre lo mismo. En Popayán el día dura 18 minutos.
- **Se entra a la hora real de la ciudad.** La saca `apps/juego/src/hora.ts` con `luz.utc`; `core` no mira el reloj. `luz.entrada` queda para `?medir` y las fotos, que necesitan siempre la misma.
- **La hora se puede fijar.** `Escena.fijarHora` la detiene. La página la usa con `?hora=17:30`, y `?medir` se queda en la de entrada para comparar siempre lo mismo. Con «reducir movimiento» el día tampoco avanza.
- **El sol se calcula, los colores se escogen.** `core/src/luz/sol.ts` saca la posición del sol del lugar, el día y la hora. La ciudad entrega el color y la fuerza de la luz en algunos momentos del día y `core/src/luz/dia.ts` mezcla los dos más cercanos.
- **La sombra va por paradas y nunca salta.** Hay dos soles seguidos que se reparten la luz: mientras uno se apaga, el otro se enciende. Cada mapa se rehace solo cuando su sol no alumbra, cada 1° en celular y cada 0,5° en computador, y de noche ninguno. Mover la cámara no los rehace. La gente recibe la sombra de los edificios, pero la suya es una mancha suave en el piso.
- **El cielo se pinta de último.** `core/src/escena/cielo.ts` mezcla tres colores, el sol y unas nubes que salen de manchas hechas con código (`core/src/luz/nubes.ts`). Como va al fondo, no gasta en lo que tapan los edificios. Las nubes dan vueltas enteras en un día: a medianoche no saltan.
- **La noche se ve.** Una luz pareja y otra suave y sin sombra, que hace de luna, dejan caminar donde no llega un farol. Sin sol no se leen las sombras, así que la noche cuesta menos que el día.
- **Los faroles alumbran con un mapa y no con luces reales.** `core/src/alumbrado/mapa.ts` pinta desde arriba el círculo de cada foco, y cada píxel lo lee una sola vez, haya diez focos o cien. El mapa tiene cuatro canales, y con eso queda lleno: uno por grupo de focos, con su color, su horario y las alturas que alumbra. `core/src/escena/alumbrado.ts` lo suma a cualquier material con `alumbrar`: suelo, edificios, objetos, árboles, gente y animales. Va de último, después de cualquier otro cambio al material, para no borrarlo. De día no se lee.
- **La luz es un dato de quien la lleva.** Un `Modelo` o un adorno de fachada trae su `foco`, y el core calcula dónde queda. Si la lámpara va al final de un brazo, como en las farolas de calle, el `foco` del modelo dice en `en` a cuántos metros del pie. Los reflectores y la luz de los portales van sueltos en `Alumbrado.focos`. Lo que se ve prendido sin alumbrar, como las luces de piso, lleva `brillo` y no `foco`. Horas y colores están en `paquetes/popayan/src/alumbrado.ts`.
- **No prende todo al tiempo.** Cada foco tiene un turno que sale de su `id`, y cuánto alumbra depende solo de la hora. El mapa se repinta únicamente donde algo cambió, unas ocho veces por segundo mientras dura.

### Viento y humo

- **El viento sale de la hora y de un reloj propio.** `Ciudad.viento` dice hacia dónde sopla y con qué fuerza a cada hora. La fuerza cambia cuánto se mueven las cosas, nunca qué tan seguido: si no, saltarían. El reloj (`core/src/viento/viento.ts`) da la vuelta cada 64 segundos y todas las ondas caben enteras en ella. Lo demás lo hace la tarjeta gráfica con lo que comparte `core/src/escena/viento.ts`.
- **Las banderas van aparte de los muros.** Una lámina con `alViento` sale a una segunda malla (`core/src/edificio/telas.ts`) que se pinta en una sola llamada para toda la ciudad. Cada punto sabe cuánta tela lo separa de la orilla cosida: ahí no se mueve, y en la otra punta es donde más.
- **El viento no mueve las sombras.** La de un árbol o una bandera es la de su forma quieta, porque moverla pediría rehacer el mapa en cada cuadro.
- **El humo es un dato de la ciudad.** `Ciudad.humo` es una lista de fuentes con su sitio, altura y radio. Si una dice su `negocio`, solo echa humo mientras esté abierto: crece y se va en unos segundos, aunque el puesto aparezca de una. `core/src/escena/humo.ts` las dibuja todas en una sola llamada, y en ninguna si no hay humo. Son cuadros suaves que miran a la cámara; la tarjeta gráfica los sube, los abre y los corre con el viento. Se deshacen a unos 3 m del piso, y reciben el sol y los faroles como cualquier otro material.

### Pintar y medir

- **El viento arrastra cosas por el piso.** `Ciudad.livianas` dice qué son y dónde se riegan, y `core/src/livianas` las mueve con el mismo viento de las hojas. Ruedan por rachas, resbalan por los muros y no suben andenes, así que se juntan contra ellos. Se riegan después del primer cuadro, para no demorar la entrada, y solo se mueven las que ve la cámara de cerca. Al alejarse vuelven a su sitio: si no, todas acabarían en la misma esquina.
- **Se pinta según lo que se mueve.** `core/src/escena/bucle.ts` va a 60 cuadros por segundo al andar o girar con las flechas. Si solo se mueven la gente o los animales, va a 60 en computador y a 30 en celular, para cuidar la batería; con palomas en el aire sube a 60. Al mover la mirada, un celular va hasta 60 y un computador, hasta lo que dé la pantalla. Sin nadie a la vista, o a más de 200 m (130 para los animales), va cerca de 30 si hay hojas, banderas o humo a menos de 40 m, y si no a 15: basta para las nubes y las sombras. Se detiene con la pestaña oculta. Si el equipo pide menos movimiento, todos, el viento y el día quedan quietos, las palomas pasan a la cornisa sin volar, el perro que acompaña no camina y aparece sentado cerca, el cielo queda sin aves, no hay humo y se pinta solo cuando algo cambia.
- **La nitidez se adapta.** Si la imagen va a saltos, `core/src/escena/calidad.ts` dibuja menos puntos y los recupera cuando sobra tiempo. Con tope de 30 no se sabe cuánto sobra: prueba a subir y, si no aguanta, espera cada vez más. Los aparatos táctiles empiezan con una sombra y una densidad menores.
- **Lo nuevo se dibuja desde el primer cuadro.** Three.js arma el programa de un material la primera vez que lo pinta, y eso se siente como un tirón a mitad del paseo. Por eso la malla de banderas se pinta siempre, aunque no se vea.
- **Lo que solo se ve a ciertas horas se dibuja una vez al cargar.** Los halos, las ventanas y el humo pasan por el primer cuadro sin pintar color (`core/src/escena/estreno.ts`): así la tarjeta arma sus programas ahí y no a mitad del paseo.
- **El core mueve y cuenta; el juego mide.** `crearEscena` entrega un control pequeño: `mover`, `soltar`, `contar` y `fijarHora`. Al abrir la página con `?medir`, `apps/juego/src/medir.ts` recorre la ciudad desde el aire, desde el arranque y desde la llegada al Puente del Humilladero, que es la vista más pesada, en casi tres minutos y con la hora fija, y al final deja correr el día para ver cuánto cuesta rehacer las sombras. Muestra un resumen para copiar, con el primer dibujo repartido en sus partes: bajar, leer el código, generar, armar los programas de la tarjeta y pintar. Al medir, la carga espera a la tarjeta en cada cuadro. Nada se envía.
- **La ciudad se arma por partes.** De corrido congelaría la página. `crearEscena` hace pausas (`core/src/escena/pausas.ts`) entre un paso y otro, entre los dibujos del piso y entre los cuadros de edificios, pero solo si ya trabajó 12 ms seguidos. Primero pone el piso y los edificios que caben en la vista al entrar o están a menos de 130 m, los pinta y avisa (`alPintar`): ahí se quita la portada. Después, con la imagen quieta, pone lo que queda de espaldas. El piso va en dos mallas y no en cuadros, para sumar una sola llamada; en el corte no queda ningún borde, porque cada costado se decide mirando el piso completo (`core/src/suelo/suelo.ts`). Se cumple cuando está toda: antes no oye teclas ni dedos, así nadie puede girar y ver un hueco. La portada es de la página. Solo `escena` hace pausas; la lógica pura corre de corrido, y así podría pasar a un hilo aparte.

## Límites de hoy

- Solo las calles con alturas en `paquetes/popayan/src/terreno.ts` suben y bajan; lo demás es plano. Casi todas esas alturas salen de un modelo con ±2 m de error y se dejaron suaves.
- En un celular con pantalla de 90 cuadros por segundo se anda a 45: el tope de 60 solo puede saltarse cuadros enteros.
- No se entra a los edificios, salvo a sus portales, y no hay saltos.
- Al esquivar al jugador, alguien puede pisar un bordillo o rozar una banca: se aparta sin mirar qué hay al lado.
- El tamaño del suelo y la distancia hasta la que se dibuja están ajustados a un centro histórico; una ciudad más grande pedirá calcularlos.
- Las fachadas sin receta son estimadas: se parecen a las del centro, pero no a la casa que hay ahí. Los muros que no dan a una calle del mapa quedan lisos. Las puertas y ventanas van a ras del muro, salvo donde la receta les da fondo.
- No se leen los edificios cuyo borde viene partido en varios pedazos en OpenStreetMap.
- El ancho de casi todas las calles y andenes es estimado: según su tipo de vía o, en las cuadras de `paquetes/popayan/src/suelo/calles.ts`, uno por uno. Donde ese ancho no cabe entre las casas, la calzada se angosta: ese ancho también es estimado. Solo la calle 4 occidental tiene medida de foto.
- Cada casa tiene techo propio: las casas seguidas no comparten uno corrido.
- El dibujo del piso está en el Parque Caldas, la subida de la Ermita y las cuadras de `paquetes/popayan/src/suelo/calles.ts`; los demás andenes son lisos. Es plano: ni las juntas ni la moldura del bordillo tienen relieve. Con `costados`, el mismo dibujo sigue por los lados de una zona con `cota`: así se ven de piedra los muros del atrio de la Ermita sin sumar triángulos.
- Hay sombras hasta 95 m del origen del mapa; más allá solo cambia el tono de cada cara.
- Quien camina va y vuelve por su tramo: no se detiene y solo esquiva al jugador. Quien está en un puesto o sentado no se levanta, y no hay filas ni cosas en las manos. Nadie tiene cara ni manga larga, y los niños solo están sentados o de pie.
- Las palomas pueden atravesar la copa de un árbol al volar, y solo se espantan del jugador, no de quien camina. Las demás aves tampoco se espantan de la gente.
- El perro que da vueltas no sale de su círculo: si alguien se le para enfrente, espera ahí hasta que se quite.
- El perro que acompaña rodea lo que estorba y los carros, pero no a la gente que camina, y ella tampoco lo rodea: a veces se cruzan.
- El bucle no sabe si un edificio tapa a la gente: si está dentro del campo de la cámara, sigue pintando.
- Las piezas de un objeto no se mueven: en el carro de raspados gira la mano, no la rueda.
- El monumento no tiene letras, fechas ni firma, y sus relieves están simplificados.
- La luz de los faroles atraviesa los muros, no da sombra y llega hasta 110 m del origen del mapa.
- No hay luna ni estrellas.
- El brillo de las luces de piso es estimado: una foto nocturna sin fecha muestra una sola prendida. Se aclaran, pero no alumbran el piso.
- Los puestos de las 16 farolas de calle son estimados: los del costado occidental coinciden con fotos de diciembre de 2026, y los otros tres costados no se han revisado.
- Las ventanas encendidas son estimadas y salen solo en fachadas con detalles, no en las que se describen por pisos. Que los faroles del parque dan luz amarilla y que la cúpula es morada está confirmado, pero los tonos son estimados. El color de la Catedral y el de las farolas de calle están por confirmar.
- Solo los chuzos y los bailes tienen horario: el resto de la gente y los puestos son los mismos a toda hora. Al abrir y al cerrar aparecen y desaparecen de una, no se ven llegar.
- Lo que tiene horario no puede llevar foco: un bombillo seguiría alumbrando cerrado.
- Todos los días son iguales: el mismo 21 de junio, con las mismas nubes y sin lluvia.
- El viento solo mueve hojas, banderas, humo y lo que rueda por el piso. Las sombras de hojas y banderas quedan quietas, y el humo no da sombra. Contra una fachada blanca casi no se nota. La bandera del Palacio está modelada extendida, así que no cae aunque haya calma.
- Los árboles no reciben sombra y se puede pasar entre sus hojas.
- En el horizonte solo hay dos lomas, al oriente. Las nubes no hacen sombra.
