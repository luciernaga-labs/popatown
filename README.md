# Popatown

Popayán, la Ciudad Blanca, reconstruida casa por casa con código y datos abiertos.

> En construcción. Hoy muestra el centro con sus patios y techos de teja, el Parque Caldas con el monumento, sus bancas, faroles, árboles y fachadas, y gente que camina, conversa y atiende sus puestos. Vienen las palomas, un perro y los carros.

## Correrlo

Necesitas [pnpm](https://pnpm.io/es/installation). Él descarga la versión correcta de Node.

```bash
pnpm install
pnpm dev
```

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Abre el juego en local |
| `pnpm revisar` | Linter, tipos, pruebas y compilación |
| `pnpm formato` | Arregla el formato |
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
- [Créditos](CREDITOS.md)

Creado por Alejandro Mosquera en [Luciérnaga Labs](https://luciernagalabs.io). Código con licencia [MIT](LICENSE).
