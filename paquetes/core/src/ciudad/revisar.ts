import type { Ciudad, Coordenada, Luz } from './contrato.ts';

/** Busca datos que romperían el mundo. Devuelve los problemas encontrados. */
export function revisarCiudad(ciudad: Ciudad): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();

  const revisarId = (id: string) => {
    if (ids.has(id)) problemas.push(`${id}: el id está repetido.`);
    ids.add(id);
  };
  const revisarPuntos = (id: string, puntos: readonly Coordenada[], minimo: number) => {
    if (puntos.length < minimo) problemas.push(`${id}: necesita al menos ${minimo} puntos.`);
    if (!puntos.every(esCoordenada)) problemas.push(`${id}: tiene coordenadas inválidas.`);
  };
  const revisarMedida = (id: string, nombre: string, valor: number | undefined) => {
    if (valor !== undefined && !(Number.isFinite(valor) && valor > 0)) {
      problemas.push(`${id}: ${nombre} debe ser mayor que cero.`);
    }
  };

  const colorMalo = (color: number) => !Number.isInteger(color) || color < 0 || color > 0xffffff;

  revisarPuntos('origen', [ciudad.origen], 1);
  revisarPuntos('vista', [ciudad.vista.desde], 1);
  revisarMedida('vista', 'altura', ciudad.vista.altura);
  revisarMedida('estilo', 'pisosPorDefecto', ciudad.estilo.pisosPorDefecto);
  revisarMedida('estilo', 'alturaPiso', ciudad.estilo.alturaPiso);
  if (ciudad.edificios.length === 0) problemas.push('La ciudad no tiene edificios.');
  for (const { id, contorno, patios = [], altura, pisos, fachada } of ciudad.edificios) {
    revisarId(id);
    for (const anillo of [contorno, ...patios]) revisarPuntos(id, anillo, 3);
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'pisos', pisos);
    if (fachada?.cupula) {
      revisarPuntos(id, [fachada.cupula.centro], 1);
      revisarMedida(id, 'radio de la cúpula', fachada.cupula.radio);
      revisarMedida(id, 'arranque de la cúpula', fachada.cupula.arranque);
    }
    for (const frente of fachada?.frentes ?? []) {
      if (frente.pisos.length === 0)
        problemas.push(`${id}: el frente ${frente.mira} no tiene pisos.`);
      for (const { cantidad } of frente.pisos) revisarMedida(id, 'cantidad de vanos', cantidad);
      if (frente.reloj && (frente.pisos.at(-1)?.cantidad ?? 0) % 2 === 1) {
        problemas.push(`${id}: el reloj queda encima del vano del centro.`);
      }
    }
  }
  if (ciudad.vista.encuadre.length === 0) problemas.push('vista: no encuadra ningún edificio.');
  for (const id of ciudad.vista.encuadre) {
    if (!ciudad.edificios.some((edificio) => edificio.id === id)) {
      problemas.push(`vista: encuadra ${id}, que no existe.`);
    }
  }
  for (const { id, trazado, ancho } of ciudad.vias) {
    revisarId(id);
    revisarPuntos(id, trazado, 2);
    revisarMedida(id, 'ancho', ancho);
  }
  for (const { id, contorno, huecos = [], nivel = 0, color = 0 } of ciudad.suelos ?? []) {
    revisarId(id);
    for (const anillo of [contorno, ...huecos]) revisarPuntos(id, anillo, 3);
    if (!Number.isFinite(nivel)) problemas.push(`${id}: el nivel debe ser un número.`);
    if (colorMalo(color)) {
      problemas.push(`${id}: el color debe estar entre 0 y 0xffffff.`);
    }
  }
  for (const [clave, { colores, musgo = 0, densidad }] of Object.entries(ciudad.especies ?? {})) {
    if ([colores.tronco, ...colores.hojas, musgo].some(colorMalo)) {
      problemas.push(`${clave}: un color no está entre 0 y 0xffffff.`);
    }
    revisarMedida(clave, 'densidad', densidad);
  }
  for (const arbol of ciudad.arboles ?? []) {
    const { id, especie, en, altura, radioCopa, alturaLibre, radioTronco } = arbol;
    revisarId(id);
    revisarPuntos(id, [en], 1);
    if (!Object.hasOwn(ciudad.especies ?? {}, especie)) {
      problemas.push(`${id}: la especie ${especie} no existe.`);
    }
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'radio de la copa', radioCopa);
    revisarMedida(id, 'altura libre', alturaLibre);
    revisarMedida(id, 'radio del tronco', radioTronco);
    if (alturaLibre >= altura) problemas.push(`${id}: la copa empieza más arriba que la punta.`);
  }
  if (ciudad.luz) revisarLuz(ciudad.luz, problemas);
  if (ciudad.gente) {
    const { personajes, densidad, alcance } = ciudad.gente;
    revisarMedida('gente', 'densidad', densidad);
    revisarMedida('gente', 'alcance', alcance);
    if (Object.keys(personajes).length === 0) problemas.push('gente: no hay personajes.');
    for (const [clave, { altura, peso, colores }] of Object.entries(personajes)) {
      revisarMedida(clave, 'altura', altura);
      revisarMedida(clave, 'peso', peso);
      for (const [prenda, opciones] of Object.entries(colores)) {
        if (opciones.length === 0) problemas.push(`${clave}: no tiene colores de ${prenda}.`);
      }
    }
  }
  if (ciudad.creditos.length === 0) problemas.push('Faltan los créditos de los datos.');
  return problemas;
}

function revisarLuz({ utc, diaDelAno, ambientes }: Luz, problemas: string[]): void {
  const entre = (valor: number, minimo: number, maximo: number) =>
    valor >= minimo && valor <= maximo;
  if (!entre(utc, -12, 14)) problemas.push('luz: utc debe estar entre -12 y 14.');
  if (!entre(diaDelAno, 1, 366)) problemas.push('luz: el día del año debe estar entre 1 y 366.');
  for (const { hora, sol, relleno, rebote, exposicion } of ambientes) {
    const id = `luz de las ${hora}`;
    if (!entre(hora, 0, 24)) problemas.push(`${id}: la hora debe estar entre 0 y 24.`);
    const intensidades = [sol.intensidad, relleno.intensidad, rebote?.intensidad ?? 0];
    if (!intensidades.every((valor) => valor >= 0)) {
      problemas.push(`${id}: una intensidad es negativa.`);
    }
    if (rebote && !(Math.hypot(...rebote.desde) > 0)) {
      problemas.push(`${id}: el rebote no tiene dirección.`);
    }
    if (!(exposicion > 0)) {
      problemas.push(`${id}: la exposición debe ser mayor que cero.`);
    }
  }
}

function esCoordenada([longitud, latitud]: Coordenada): boolean {
  return Math.abs(longitud) <= 180 && Math.abs(latitud) <= 90;
}
