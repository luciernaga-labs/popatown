import type { Ciudad, Modelo, Pieza } from '../contrato.ts';
import { esTela } from '../tela.ts';
import { colorMalo, crearRevisor, type Revision, sonDosHoras } from './revision.ts';

export function revisarArboles(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarMedida }: Revision,
): void {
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
}

export function revisarObjetos(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarSuNegocio }: Revision,
): void {
  for (const [clave, negocio] of Object.entries(ciudad.negocios ?? {})) {
    const suyas = [negocio, negocio.domingos || negocio];
    if (!suyas.every(({ abre, cierra }) => sonDosHoras(abre, cierra))) {
      problemas.push(`${clave}: abre y cierra deben ser dos horas distintas, entre 0 y 24.`);
    }
  }
  for (const [clave, modelo] of Object.entries(ciudad.modelos ?? {})) {
    revisarModelo(clave, modelo, problemas);
  }
  for (const { id, modelo, en, giro = 0, escala, negocio } of ciudad.objetos ?? []) {
    revisarId(id);
    revisarSuNegocio(id, negocio);
    if (negocio !== undefined && ciudad.modelos?.[modelo]?.focos?.length) {
      problemas.push(`${id}: lo que abre y cierra no puede llevar foco: alumbraría cerrado.`);
    }
    revisarPuntos(id, [en], 1);
    if (!Object.hasOwn(ciudad.modelos ?? {}, modelo)) {
      problemas.push(`${id}: el modelo ${modelo} no existe.`);
    }
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    if (escala !== undefined) {
      if (!(Number.isFinite(escala) && escala > 0)) {
        problemas.push(`${id}: la escala debe ser mayor que cero.`);
      }
      const { solidos, focos } = ciudad.modelos?.[modelo] ?? {};
      if (solidos || focos) {
        problemas.push(
          `${id}: con escala no puede llevar sólidos ni foco: quedarían de otro tamaño.`,
        );
      }
    }
  }
}

function revisarModelo(clave: string, modelo: Modelo, problemas: string[]): void {
  const { piezas, lejos = [], solidos = [], asientos = [], brillo = 0 } = modelo;
  const revisarMedida = crearRevisor(problemas);
  for (const [i, version] of [{ desde: 0, piezas }, ...lejos].entries()) {
    const nombre = i === 0 ? clave : `${clave}, versión ${i + 1}`;
    if (version.piezas.length === 0) problemas.push(`${nombre}: no tiene piezas.`);
    if (i > 0 && !(version.desde > (lejos[i - 2]?.desde ?? 0))) {
      problemas.push(`${nombre}: debe empezar más lejos que la anterior.`);
    }
    for (const [j, pieza] of version.piezas.entries()) {
      const id = `${nombre}, ${pieza.forma} ${j + 1}`;
      revisarPieza(id, pieza, problemas);
      if (esTela(pieza)) problemas.push(`${id}: al viento solo va en un adorno de fachada.`);
    }
  }
  if (!(brillo >= 0 && brillo <= 1)) problemas.push(`${clave}: el brillo va de 0 a 1.`);
  for (const { radio } of solidos) revisarMedida(clave, 'radio de un sólido', radio);
  for (const [, alto] of asientos) revisarMedida(clave, 'altura de un asiento', alto);
}

export function revisarPieza(id: string, pieza: Pieza, problemas: string[]): void {
  const tonos = 'tonos' in pieza && pieza.tonos ? [pieza.tonos.arriba, pieza.tonos.abajo] : [];
  if ([pieza.color, ...tonos].some(colorMalo)) {
    problemas.push(`${id}: un color no está entre 0 y 0xffffff.`);
  }
  if ('lados' in pieza && !(Number.isInteger(pieza.lados) && pieza.lados >= 3)) {
    problemas.push(`${id}: necesita al menos 3 lados.`);
  }
  if (!tieneForma(pieza)) problemas.push(`${id}: tiene una medida inválida o le faltan puntos.`);
}

function tieneForma(pieza: Pieza): boolean {
  const positivas = (medidas: readonly number[]) => medidas.every((medida) => medida > 0);
  switch (pieza.forma) {
    case 'caja':
      return positivas([...pieza.medidas, ...(pieza.tapa ?? [])]);
    case 'torno':
      return pieza.perfil.length > 1 && pieza.perfil.every(([radio]) => radio >= 0);
    case 'tubo':
      return pieza.puntos.length > 1 && positivas(pieza.puntos.map(([, radio]) => radio));
    case 'casco': {
      const [primero = []] = pieza.cortes;
      return (
        pieza.cortes.length > 1 &&
        primero.length > 2 &&
        pieza.cortes.every(({ length }) => length === primero.length)
      );
    }
    case 'lamina': {
      const [primera = []] = pieza.filas;
      return (
        pieza.filas.length > 1 &&
        primera.length > 1 &&
        pieza.filas.every(({ length }) => length === primera.length)
      );
    }
  }
}
