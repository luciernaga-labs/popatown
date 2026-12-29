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

El core recibe una `Ciudad`, definida en `paquetes/core/src/ciudad/contrato.ts`. Son solo datos: origen, estilo, edificios, vías y créditos. Otra ciudad sería otro paquete que entrega ese mismo objeto, sin tocar el core.

El core tiene dos entradas:

- `@popatown/core`: lógica pura. Corre en Node y se prueba sin navegador.
- `@popatown/core/escena`: lo que dibuja, con Three.js. Es lo único que puede usarlo.

## Decisiones

- **Las fronteras se prueban.** `herramientas/fronteras.test.ts` falla si un paquete importa lo que no debe o si el core menciona a Popayán.
- **El dato real manda.** La altura de un edificio sale de su `altura`, luego de sus `pisos` y solo al final del estilo de la ciudad.
- **Una receta por edificio.** Lo que se ve en las fotos va en `paquetes/popayan/src/fachadas/`, aparte de los datos de OpenStreetMap, para poder bajarlos de nuevo sin perder nada.
- **El origen del mapa es fijo.** No depende de dónde aparece el jugador.
- **La cámara sube, no choca.** Al acercarse a un edificio pasa por encima. La altura mínima solo depende de dónde está, así que no hay saltos y al salir vuelve a bajar.
- **La ciudad dice qué edificios encuadrar, no cómo.** El core abre y corre la lente según la forma de la pantalla; la cámara no se mueve de donde la dejó la persona.
- **Se pinta solo cuando algo cambia.** Cuando haya carros y gente, habrá que cambiar a un ciclo continuo.

## Límites de hoy

- El terreno es plano.
- La cámara no baja al nivel de la calle entre dos edificios; para eso hará falta caminar.
- El tamaño del suelo y las distancias de la cámara están ajustados a un centro histórico; una ciudad más grande pedirá calcularlos.
- Solo tienen fachada los edificios con receta; los demás muestran muros lisos.
- No se leen los edificios cuyo borde viene partido en varios pedazos en OpenStreetMap.
- El ancho de las vías es estimado según su tipo.
