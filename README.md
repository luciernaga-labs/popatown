# Popatown

Una representación digital de Popayán, la Ciudad Blanca de Colombia, hecha con código y datos abiertos. Su centro histórico se recorre a pie, en 3D y desde el navegador.

**[Caminar por Popatown](https://popatown.com)**, en computador o celular, sin instalar nada.

[![Representación digital de la Catedral de Popayán y el Parque Caldas, en Popatown](apps/juego/public/compartir.jpg)](https://popatown.com)

Está en construcción. Hoy lo más detallado es el Parque Caldas, con sus fachadas, árboles, puestos, aves y la gente que lo llena; varias cuadras de las calles 4 y 5 hasta la Ermita, y el teatro, la biblioteca y dos museos. Por las calles pasan carros y motos, y a los que están parqueados se puede subir, igual que a unos monopatines. El día pasa: se entra a la hora que es en Popayán y el día entero dura 18 minutos; de noche alumbran los faroles, la Catedral y algunas ventanas.

## Correrlo

Necesitas [pnpm](https://pnpm.io/es/installation). Él descarga la versión correcta de Node.

```bash
pnpm install
pnpm dev
```

## Caminar

Se empieza en el parque, frente a la Catedral. En un aparato con teclado y pantalla táctil sirven las dos formas.

| Con los dedos | Qué hace |
|---|---|
| Pulgar en la mitad izquierda | Caminar; empujado hasta el borde, correr |
| Pulgar en la mitad derecha | Mirar |
| Tocar un monopatín, una moto o un carro parqueado que esté al lado | Subirse; ahí el pulgar izquierdo acelera, frena y dobla |
| Soltar la palanca y tocar el carro, la moto o el manubrio | Bajarse |
| Dos toques seguidos en la mitad derecha, a pie o en moto | Cambiar entre verse desde atrás y mirar desde los ojos. Cada uno se recuerda aparte |
| Botón de la corneta | Aparece en carro y en moto: pitar |
| Botón de arriba a la izquierda | Quitar o poner el sonido |

| Con teclado y ratón | Qué hace |
|---|---|
| `W` `A` `S` `D` | Caminar |
| Flechas | Mirar |
| Clic en la ciudad y mover el ratón | Mirar |
| `Shift` | Correr |
| `E` junto a un monopatín, una moto o un carro parqueado | Subirse; ahí `A` y `D` doblan, `S` frena y `Shift` acelera más. Si hay varios, al que se mira. Con la misma tecla se baja |
| `V` | A pie o en moto, cambiar entre verse desde atrás y mirar desde los ojos |
| `H` | Pitar, en carro o en moto |
| `M` | Quitar o poner el sonido |
| `Esc` | Soltar el ratón |

En «Mi personaje» se escoge cómo se ve quien juega: piel, pelo, ropa y el casco para la moto. Mientras se escoge, se ve de frente. Es opcional y queda guardado solo en ese navegador.

Con un apodo se ve a otras personas que estén en la ciudad, hasta 30 a la vez, y ellas ven a quien juega. También es opcional: se puede seguir solo. El apodo queda en el navegador, y el servidor no guarda nada.

Cada visita entra por un punto distinto del Parque Caldas, mirando a la Catedral.

Hay un monopatín en el Parque Caldas y otros en el Humilladero, San Francisco, el Museo Negret, la Casa Mosquera y la Ermita. Cada vehículo queda donde uno lo deja, y ahí se puede volver a tomar. Todos andan por donde se camina: andenes, plazas y pasto. La gente se asusta y se quita.

## Ver una hora

Se entra a la hora que es en Popayán y desde ahí el día pasa solo, más rápido que el de verdad: dura 18 minutos. Para dejarlo quieto en una hora se agrega a la dirección, por ejemplo `?hora=17:30`. Cambia cuánta gente y cuántos carros hay, y también quiénes salen, según la hora y el día: con `?dia=domingo` se entra otro día, y se puede juntar así: `?dia=domingo&hora=10`. También sirven `?dia=festivo`, el próximo festivo de Colombia, y una fecha, como `?dia=2027-03-25`. Con «Estoy aquí», en «Acerca de», se copia un enlace que abre en el mismo sitio, mirando igual y a la misma hora. La luna sale, se pone y cambia de fase como la de verdad en esa fecha. El viento sigue la hora: casi calma en la mañana y más fuerte en la tarde. Si el aparato pide menos movimiento, el día se queda a las 9:00 y no hay viento ni humo. De 17:00 a 21:00 sale humo del puesto de chuzos, frente a la Catedral.

## Ver la lluvia

El clima es el que hace en ese momento en Popayán, aunque en el juego sea otra hora: de día sale del reporte del aeropuerto y de noche, de Open-Meteo. Se entra en seco y el cielo cambia de a poco. Si llueve, abajo aparece «Quitar la lluvia» (en celular, arriba), y el juego recuerda lo que se escogió. Si no hay dato, la ciudad queda seca.

Para ver otro tiempo se agrega a la dirección: `?tiempo=nublado`, `llovizna`, `lluvia` o `aguacero`. Con varios, como `?tiempo=seco,aguacero`, se pasa de uno a otro poco a poco. También se puede juntar: `?tiempo=lluvia&hora=20`. Si el aparato pide menos movimiento, el piso se moja pero no se ven caer las gotas.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Abre el juego en local |
| `pnpm revisar` | Linter, tipos, pruebas y compilación |
| `pnpm formato` | Arregla el formato |
| `pnpm portada` | Con el juego abierto, repite la imagen de arriba, que también sale al compartir el enlace |
| `pnpm calles` | Mide calzada, andenes y cruces cuadra por cuadra, de la peor a la mejor |
| `pnpm piso` | Vuelve a recortar el piso. Hace falta después de cambiar calles, andenes, zonas o contornos de casas |
| `pnpm fachadas` | Mide edificios, compara mallas y toma capturas de las fachadas |
| `pnpm --filter @popatown/popayan datos centro` | Baja de nuevo una zona de OpenStreetMap: `centro`, `oriente`, `norte` u `occidente` |

## Publicación

Cloudflare publica `main` y crea un link de prueba para las demás ramas del repositorio. Se configura en su panel, en **Settings → Build**:

| Campo | Valor |
|---|---|
| Build command | `pnpm revisar` |
| Deploy command | `pnpm publicar` |
| Preview command | `pnpm publicar-prueba` |

El sitio es de archivos, menos `/tiempo`, `/sala` y `/cuantos`: ahí corre el código de `apps/juego/servidor`. El Worker se describe en `apps/juego/cloudflare.config.ts`. `pnpm publicar` sube lo último que se compiló, así que antes va `pnpm revisar`. Para probar en local lo mismo que se publica: `pnpm build` y después `pnpm --filter @popatown/juego exec vite preview`.

La dirección pública se cambia en `apps/juego/sitio/sitio.ts`. De ahí la toman la página y los archivos para buscadores.

## Contribuir

Lo más fácil es adoptar un edificio: se describe su fachada en una receta corta. Empieza por [cómo contribuir](CONTRIBUIR.md) y sigue con la [guía de fachadas](docs/guia-fachadas.md). Para tocar el motor, lee antes la [arquitectura](docs/arquitectura.md).

## Gracias

- A [Bogotown](https://github.com/juliannunezbarrero/bogotown), de Julián Núñez y colaboradores, que mostró que una ciudad colombiana cabe en el navegador. De ahí se adaptó el andar de la gente.
- A [CITYWALK](https://github.com/WanderingTofu/citywalk), de WanderingTofu, por enseñar cómo pasar de un mapa abierto a una ciudad que se camina.
- A [Claude](https://claude.com), de Anthropic, con el que se construyó Popatown.
- A quienes hacen [OpenStreetMap](https://www.openstreetmap.org/copyright), de donde salen las calles y los edificios.

Popatown es independiente: ninguno de ellos lo patrocina ni lo respalda. Las licencias, los datos y las fotos consultadas están en los [créditos](CREDITOS.md).

Creado por Alejandro Mosquera en [Luciérnaga Labs](https://luciernagalabs.io). Código con licencia [MIT](LICENSE).
