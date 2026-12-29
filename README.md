# Popatown

Popayán, la Ciudad Blanca, reconstruida casa por casa con código y datos abiertos.

> En construcción. Hoy muestra el centro con sus patios y techos de teja, el Parque Caldas con el monumento, sus bancas, faroles, farolas de calle, árboles y fachadas, gente que camina, conversa y atiende sus puestos, palomas que se espantan y un perro. El día pasa: se entra a las 9 de la mañana y en 18 minutos reales vuelven a ser las 9; de noche alumbran los faroles, la Catedral y algunas ventanas. Se recorre caminando en primera persona. Vienen los carros.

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

| Con teclado y ratón | Qué hace |
|---|---|
| `W` `A` `S` `D` | Caminar |
| Flechas | Mirar |
| Clic en la ciudad y mover el ratón | Mirar |
| `Shift` | Correr |
| `Esc` | Soltar el ratón |

## Ver una hora

El día pasa solo. Para dejarlo quieto en una hora se agrega a la dirección, por ejemplo `?hora=17:30`. El viento sigue la hora: casi calma en la mañana y más fuerte en la tarde. Si el aparato pide menos movimiento, el día se queda a las 9:00 y no hay viento.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Abre el juego en local |
| `pnpm revisar` | Linter, tipos, pruebas y compilación |
| `pnpm formato` | Arregla el formato |
| `pnpm fachadas` | Mide edificios, compara mallas y toma capturas de las fachadas |
| `pnpm --filter @popatown/popayan datos` | Baja de nuevo los datos de OpenStreetMap |

## Publicación

Cloudflare publica `main` y crea un link de prueba para las demás ramas del repositorio. Se configura en su panel, en **Settings → Build**:

| Campo | Valor |
|---|---|
| Build command | `pnpm revisar` |
| Deploy command | `pnpm publicar` |
| Preview command | `pnpm publicar-prueba` |

## Más

- [Arquitectura](docs/arquitectura.md)
- [Cómo contribuir](CONTRIBUIR.md)
- [Guía de fachadas](docs/guia-fachadas.md)
- [Créditos](CREDITOS.md)

Creado por Alejandro Mosquera en [Luciérnaga Labs](https://luciernagalabs.io). Código con licencia [MIT](LICENSE).
