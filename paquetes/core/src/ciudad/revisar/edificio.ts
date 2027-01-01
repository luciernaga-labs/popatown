import type { Acabado, Ciudad, Cupula, Detalle, Hoja } from '../contrato.ts';
import { cabenOvalos } from '../ovalos.ts';
import { esTela } from '../tela.ts';
import { revisarPieza } from './objetos.ts';
import { colorMalo, crearRevisor, type Revision } from './revision.ts';

export function revisarDesgaste(ciudad: Ciudad, { problemas, revisarMedida }: Revision): void {
  const { desgaste, hojas = {} } = ciudad.estilo;
  if (!desgaste && Object.keys(hojas).length > 0) {
    problemas.push('estilo: las hojas necesitan desgaste.');
  }
  for (const [clave, hoja] of Object.entries(hojas)) revisarHoja(clave, hoja, problemas);
  if (desgaste) {
    const { color, alto, fuerza } = desgaste;
    if (!(Number.isInteger(color) && color >= 0 && color <= 0xffffff)) {
      problemas.push('estilo: el color del desgaste no es un color.');
    }
    revisarMedida('estilo', 'alto del desgaste', alto);
    if (!(fuerza >= 0 && fuerza <= 1)) {
      problemas.push('estilo: la fuerza del desgaste va de 0 a 1.');
    }
  }
}

export function revisarEdificios(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarMedida }: Revision,
): void {
  const { hojas = {} } = ciudad.estilo;
  if (ciudad.edificios.length === 0) problemas.push('La ciudad no tiene edificios.');
  for (const { id, contorno, patios = [], altura, pisos, fachada } of ciudad.edificios) {
    revisarId(id);
    for (const anillo of [contorno, ...patios]) revisarPuntos(id, anillo, 3);
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'pisos', pisos);
    if (!fachada) continue;
    const { cupula, cuerpos = [], desgaste: propio = 1 } = fachada;
    if (!(propio >= 0 && propio <= 2)) problemas.push(`${id}: el desgaste va de 0 a 2.`);
    if (cupula) {
      revisarPuntos(id, [cupula.centro], 1);
      revisarCupula(id, cupula, problemas);
    }
    revisarAcabado(id, fachada, problemas);
    for (const { hoja, color, abierto } of vanosConHoja([fachada, ...cuerpos])) {
      if (!Object.hasOwn(hojas, hoja)) problemas.push(`${id}: la hoja ${hoja} no existe.`);
      if (abierto) problemas.push(`${id}: un vano abierto no lleva hoja.`);
      if (color !== undefined && fachada.vidrios?.includes(color)) {
        problemas.push(`${id}: la hoja ${hoja} tiene el color de un vidrio.`);
      }
    }
    for (const [i, cuerpo] of cuerpos.entries()) {
      const nombre = `${id}, cuerpo ${i + 1}`;
      revisarPuntos(nombre, cuerpo.contorno, 3);
      revisarMedida(nombre, 'altura', cuerpo.altura);
      revisarMedida(nombre, 'desde', cuerpo.desde);
      if ((cuerpo.desde ?? 0) >= cuerpo.altura) {
        problemas.push(`${nombre}: empieza más arriba de donde termina.`);
      }
      revisarAcabado(nombre, cuerpo, problemas);
    }
  }
}

function revisarCupula(id: string, cupula: Cupula, problemas: string[]): void {
  const { radio, arranque, tope = Number.POSITIVE_INFINITY, tambor, costillas, linterna } = cupula;
  const revisarMedida = crearRevisor(problemas);
  revisarMedida(id, 'radio de la cúpula', radio);
  revisarMedida(id, 'arranque de la cúpula', arranque);
  revisarMedida(id, 'radio del tambor', tambor?.radio);
  revisarMedida(id, 'cantidad de ventanas del tambor', tambor?.ventanas);
  revisarMedida(id, 'cantidad de costillas', costillas?.cantidad);
  revisarMedida(id, 'separación de las costillas', costillas?.par);
  revisarMedida(id, 'radio de la linterna', linterna?.radio);
  if ((linterna?.lados ?? 3) < 3) problemas.push(`${id}: la linterna necesita al menos 3 lados.`);
  const alturas = [tambor?.desde ?? 0, arranque, tope];
  if (linterna) alturas.push(linterna.hasta);
  if (alturas.some((altura, i) => i > 0 && !(altura > (alturas[i - 1] ?? 0)))) {
    const sinTope = linterna && cupula.tope === undefined;
    problemas.push(
      sinTope
        ? `${id}: una cúpula con linterna necesita su tope.`
        : `${id}: las alturas de la cúpula no van de abajo hacia arriba.`,
    );
  }
}

/** Los vanos con dibujo, también los que van dentro de otro. */
function vanosConHoja(acabados: readonly Acabado[]) {
  const buscar = (detalles: readonly Detalle[]): (VanoPuesto & { readonly hoja: string })[] =>
    detalles.flatMap((detalle) => {
      if (detalle.tipo !== 'vano') return [];
      const { hoja, dentro = [] } = detalle;
      return [...(hoja === undefined ? [] : [{ ...detalle, hoja }]), ...buscar(dentro)];
    });
  return acabados.flatMap(({ frentes }) =>
    frentes.flatMap(({ detalles = [] }) => buscar(detalles)),
  );
}

type VanoPuesto = Extract<Detalle, { readonly tipo: 'vano' }>;

function revisarHoja(clave: string, hoja: Hoja, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const { ancho, alto, otro, refleja = 0, piezas } = hoja;
  const nombre = `hoja ${clave}`;
  revisarMedida(nombre, 'ancho', ancho);
  revisarMedida(nombre, 'alto', alto);
  if (colorMalo(otro)) problemas.push(`${nombre}: su segundo color no está entre 0 y 0xffffff.`);
  if (!(refleja >= 0 && refleja <= 1)) problemas.push(`${nombre}: el reflejo va de 0 a 1.`);
  const holgura = 0.001;
  for (const { en } of piezas) {
    const [x, y, suAncho, suAlto] = en;
    const empieza = x >= -holgura && y >= -holgura && suAncho > 0 && suAlto > 0;
    const termina = x + suAncho <= ancho + holgura && y + suAlto <= alto + holgura;
    if (!(empieza && termina)) problemas.push(`${nombre}: una pieza en ${en} se sale de la hoja.`);
  }
}

function revisarAcabado(id: string, acabado: Acabado, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  revisarMedida(id, 'antepecho', acabado.antepecho);
  for (const { mira, pisos, detalles = [] } of acabado.frentes) {
    const frente = `${id}, frente ${mira}`;
    if (pisos.length === 0 && detalles.length === 0) {
      problemas.push(`${frente}: no tiene pisos ni detalles.`);
    }
    for (const { cantidad } of pisos) revisarMedida(frente, 'cantidad de vanos', cantidad);
    revisarDetalles(frente, detalles, problemas);
    const abiertos = detalles.some((uno) => uno.tipo === 'vano' && uno.abierto);
    if (abiertos && acabado.antepecho) {
      problemas.push(`${frente}: un vano abierto no va en un muro con antepecho.`);
    }
  }
}

function revisarDetalles(id: string, detalles: readonly Detalle[], problemas: string[]): void {
  for (const detalle of detalles) revisarDetalle(id, detalle, problemas);
  for (const [uno, otro] of vanosEncimados(detalles)) {
    problemas.push(`${id}: los vanos en ${uno} y ${otro} se enciman.`);
  }
}

function revisarDetalle(id: string, detalle: Detalle, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const { tipo, en, base } = detalle;
  if (en?.length === 0) problemas.push(`${id}: ${tipo} no dice dónde va.`);
  if (!(en ?? []).every(Number.isFinite))
    problemas.push(`${id}: ${tipo} tiene un puesto inválido.`);
  if (!(base >= 0)) problemas.push(`${id}: ${tipo} empieza bajo el piso.`);
  if (tipo === 'reloj') {
    revisarMedida(id, 'radio del reloj', detalle.radio);
    return;
  }
  if (tipo === 'torneado') {
    const { perfil } = detalle;
    if (perfil.length < 2) problemas.push(`${id}: el torneado necesita al menos 2 puntos.`);
    if (!perfil.every(([radio]) => radio >= 0)) {
      problemas.push(`${id}: el torneado tiene un radio negativo.`);
    }
    return;
  }
  if (tipo === 'silueta') {
    const { vuelo, fondo = 0, soloCara = false } = detalle;
    const tieneCuerpo = fondo >= 0 && vuelo > -fondo;
    if (!(soloCara ? Number.isFinite(vuelo) : tieneCuerpo))
      problemas.push(`${id}: la silueta no tiene grosor.`);
    if (detalle.puntos.length < 3) problemas.push(`${id}: la silueta necesita al menos 3 puntos.`);
    return;
  }
  if (tipo === 'adorno') {
    if (!Number.isFinite(detalle.separacion ?? 0)) {
      problemas.push(`${id}: el adorno tiene una separación inválida.`);
    }
    if (detalle.piezas.length === 0) problemas.push(`${id}: el adorno no tiene piezas.`);
    for (const pieza of detalle.piezas) revisarPieza(`${id}, adorno`, pieza, problemas);
    return;
  }
  revisarMedida(id, `ancho de ${tipo}`, detalle.ancho);
  revisarMedida(id, `alto de ${tipo}`, detalle.alto);
  if (tipo === 'letrero') {
    if (detalle.texto.trim() === '') problemas.push(`${id}: el letrero no dice nada.`);
    const { separacion = 0 } = detalle;
    if (!Number.isFinite(separacion) || separacion < 0) {
      problemas.push(`${id}: la separación del letrero no puede ser negativa.`);
    }
    if (colorMalo(detalle.color)) {
      problemas.push(`${id}: el color del letrero no está entre 0 y 0xffffff.`);
    }
  }
  if (tipo === 'vano') {
    const { marco, fondo, abierto, dentro } = detalle;
    revisarMedida(id, 'ancho del marco', marco?.ancho);
    revisarMedida(id, 'fondo del vano', fondo);
    if (abierto && fondo !== undefined) problemas.push(`${id}: un vano abierto no lleva fondo.`);
    if (dentro && !abierto && fondo === undefined) {
      problemas.push(`${id}: un vano con algo dentro necesita fondo.`);
    }
    if (dentro?.some((uno) => uno.tipo === 'letrero')) {
      problemas.push(`${id}: un letrero va en el muro de la calle, no dentro de un vano.`);
    }
    revisarDetalles(`${id}, dentro del vano`, dentro ?? [], problemas);
    if (dentro?.some((uno) => uno.tipo === 'adorno' && uno.piezas.some(esTela))) {
      problemas.push(`${id}: dentro de un vano no puede haber telas al viento.`);
    }
  }
  if (tipo === 'baranda') {
    revisarMedida(id, 'cantidad de la baranda', detalle.cantidad);
    if (!(detalle.vuelo >= 0)) problemas.push(`${id}: el vuelo de la baranda es negativo.`);
    if (detalle.material === 'ovalos' && !cabenOvalos(detalle)) {
      problemas.push(`${id}: los óvalos de la baranda no caben.`);
    }
    if (detalle.material === 'rombos' && detalle.vuelo > 0) {
      problemas.push(`${id}: una reja de rombos no lleva vuelo.`);
    }
  }
  if (tipo === 'columna') {
    revisarMedida(id, 'pedestal', detalle.pedestal);
    if (detalle.forma !== 'cuadrada' && !(detalle.separacion >= 0))
      problemas.push(`${id}: la columna queda dentro del muro.`);
  }
  if (tipo === 'relieve') {
    revisarMedida(id, 'vuelo del relieve', detalle.vuelo);
    revisarMedida(id, 'borde del relieve', detalle.borde);
    if ((en === undefined) !== (detalle.ancho === undefined)) {
      problemas.push(`${id}: un relieve lleva puestos y ancho, o ninguno de los dos.`);
    }
  }
}

function vanosEncimados(detalles: readonly Detalle[]): (readonly [number, number])[] {
  const vanos = detalles.flatMap((detalle) =>
    detalle.tipo === 'vano' ? detalle.en.map((en) => ({ ...detalle, en })) : [],
  );
  return vanos.flatMap((uno, i) =>
    vanos
      .slice(i + 1)
      .filter(
        (otro) =>
          Math.abs(uno.en - otro.en) < (uno.ancho + otro.ancho) / 2 &&
          uno.base < otro.base + otro.alto &&
          otro.base < uno.base + uno.alto,
      )
      .map((otro) => [uno.en, otro.en] as const),
  );
}
