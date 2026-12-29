# Cómo contribuir

1. Haz un fork y clónalo.
2. Crea una rama: `git switch -c feat/lo-que-vas-a-hacer`.
3. Haz el cambio y corre `pnpm revisar`.
4. Abre el pull request y llena la plantilla.

## Commits

Cortos, de una sola línea y con el formato estándar. Se revisan solos al hacer el commit.

```text
feat: agrega la Torre del Reloj
fix: corrige el ancho de la carrera 7
docs: explica cómo bajar los datos
```

Tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `perf`, `style`, `build`, `chore`. El título del pull request sigue el mismo formato.

## Reglas del código

- El core no sabe nada de Popayán. Mira [la arquitectura](docs/arquitectura.md).
- Nombres, comentarios y textos en español.
- No uses Google Maps ni Street View para sacar datos o medidas: sus reglas no lo permiten.
- Si traes fotos, datos o código de otros, agrégalos a [CREDITOS.md](CREDITOS.md).

## Para quien revisa

No usamos GitHub Actions. Antes de aprobar, baja la rama, lee los cambios y luego corre `pnpm revisar`. Para revisar el título y la descripción, con [GitHub CLI](https://cli.github.com):

```bash
pnpm validar-pr 12
```
