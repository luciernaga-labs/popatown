/** Compara la descripción de un PR con la plantilla. Devuelve los problemas encontrados. */
export function revisarDescripcion(texto: string, plantilla: string): string[] {
  const secciones = leerSecciones(texto);
  const problemas: string[] = [];

  for (const [titulo, esperado] of leerSecciones(plantilla)) {
    const contenido = secciones.get(titulo);
    if (contenido === undefined) {
      problemas.push(`Falta la sección "${titulo}".`);
    } else if (contenido === '') {
      problemas.push(`La sección "${titulo}" está vacía.`);
    } else {
      for (const [, punto = ''] of esperado.matchAll(/^- \[ \] (.+)$/gm)) {
        if (!contenido.toLowerCase().includes(`- [x] ${punto.toLowerCase()}`)) {
          problemas.push(`Falta marcar: ${punto}`);
        }
      }
    }
  }
  return problemas;
}

function leerSecciones(texto: string): Map<string, string> {
  const sinComentarios = texto.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '');
  const secciones = new Map<string, string>();
  for (const bloque of sinComentarios.split(/^## /m).slice(1)) {
    const [titulo = '', ...lineas] = bloque.split('\n');
    secciones.set(titulo.trim(), lineas.join('\n').trim());
  }
  return secciones;
}
