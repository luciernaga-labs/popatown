import type { Detalle, Estilo, Rumbo } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { ladosDe } from '../malla/planos.ts';
import { type Anillo, orientar, triangular } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { HACIA, ponerAbanico, ponerCaja, type Rango, type Tramo, ubicar } from './tramo.ts';

type De<T extends Detalle['tipo']> = Extract<Detalle, { readonly tipo: T }>;
type Colores = Estilo['colores'];
/** Un punto de una forma vista de frente: metros a la derecha de su centro y metros desde su base. */
type Trazo = readonly (readonly [lado: number, alto: number])[];

/** Metros que sobresalen del muro. El marco tapa el borde del vano. */
const VUELO_VANO = 0.05;
const VUELO_MARCO = 0.1;
/** Metros que una silueta se mete detrás del muro. Sin ellos, un remate visto desde el aire sería una lámina. */
const FONDO_SILUETA = 0.3;
const DIENTE = { ancho: 0.35, alto: 0.2, cada: 1 };
/** Lados de un arco. Desde este ancho en metros lleva más, o se le notan. */
const ARCO = { lados: 6, ladosAncho: 8, desde: 1.5 };
/** Un arco rebajado sube esta parte de su ancho. */
const FLECHA = 1 / 6;

/** `miras` son todos los rumbos con receta: hacia ellos dobla lo que recorre el frente completo. */
export function ponerDetalles(
  malla: Malla,
  tramo: Tramo,
  detalles: readonly Detalle[],
  miras: readonly Rumbo[],
  { colores }: Estilo,
): void {
  for (const detalle of detalles) {
    if (detalle.tipo === 'relieve') {
      for (const lados of ladosDelRelieve(tramo, detalle, miras)) {
        ponerRelieve(malla, tramo, lados, detalle, colores);
      }
      continue;
    }
    for (const en of detalle.en) {
      const centro = centroDe(tramo, en);
      if (detalle.tipo === 'vano') ponerVano(malla, tramo, centro, detalle, colores);
      else if (detalle.tipo === 'silueta') ponerRemate(malla, tramo, centro, detalle, colores);
      else if (detalle.tipo === 'columna') ponerColumna(malla, tramo, centro, detalle, colores);
      else ponerReloj(malla, tramo, centro, detalle, colores);
    }
  }
}

/** `u` va hacia la izquierda de quien mira, y los puestos hacia la derecha. */
const centroDe = ({ largo }: Tramo, en: number) => largo / 2 - en;

function ladosDelRelieve(
  tramo: Tramo,
  { en, ancho = 0, vuelo }: De<'relieve'>,
  miras: readonly Rumbo[],
): Rango[] {
  if (!en) return [deLadoALado(tramo, vuelo, miras)];
  return en.map((puesto) => {
    const centro = centroDe(tramo, puesto);
    return [centro - ancho / 2, centro + ancho / 2];
  });
}

/** El frente entero, más lo que haga falta para cerrar la esquina con el relieve del lado vecino. */
function deLadoALado({ u, largo }: Tramo, vuelo: number, miras: readonly Rumbo[]): Rango {
  const hayFrente = (lado: 1 | -1) =>
    miras.some((mira) => (HACIA[mira].x * u.x + HACIA[mira].z * u.z) * lado > 0.7);
  return [hayFrente(-1) ? -vuelo : 0, largo + (hayFrente(1) ? vuelo : 0)];
}

export function ponerVano(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { ancho, base, alto, forma = 'recto', marco, color }: Omit<De<'vano'>, 'tipo' | 'en'>,
  { carpinteria, piedra }: Colores,
): void {
  const hoja = color ?? carpinteria;
  const lados = ancho < ARCO.desde ? ARCO.lados : ARCO.ladosAncho;
  const hueco = trazarVano(forma, ancho, alto, lados);
  if (!marco) {
    ponerTrazo(malla, tramo, [centro, base], hueco, [0, VUELO_VANO], hoja);
    return;
  }
  const { ancho: grosor, color: tono = piedra } = marco;
  const borde = trazarVano(forma, ancho + grosor * 2, alto + grosor, lados);
  // El vano sigue por debajo del marco: así no queda una rendija entre los dos.
  ponerTrazo(malla, tramo, [centro, base], borde, [VUELO_VANO, VUELO_VANO], hoja);
  ponerAro(malla, tramo, [centro, base], hueco, borde, grosor, VUELO_MARCO, tono);
}

/** El borde de un vano, de abajo a la izquierda a abajo a la derecha. */
export function trazarVano(
  forma: De<'vano'>['forma'],
  ancho: number,
  alto: number,
  lados: number = ARCO.lados,
): Trazo {
  const mitad = ancho / 2;
  if (forma === 'recto') {
    return [
      [-mitad, 0],
      [-mitad, alto],
      [mitad, alto],
      [mitad, 0],
    ];
  }
  const flecha = forma === 'arco' ? mitad : ancho * FLECHA;
  const radio = (mitad * mitad + flecha * flecha) / (2 * flecha);
  const apertura = Math.asin(Math.min(mitad / radio, 1));
  const curva = Array.from({ length: lados + 1 }, (_, i) => {
    const angulo = ((i / lados) * 2 - 1) * apertura;
    return [Math.sin(angulo) * radio, alto - radio + Math.cos(angulo) * radio] as const;
  });
  return [[-mitad, 0], ...curva, [mitad, 0]];
}

/**
 * Un marco: la cara y el canto exterior de lo que queda entre dos trazos con los mismos puntos.
 * Si nace del piso queda abierto por debajo, como una puerta; si no, se cierra con el mismo grosor.
 */
function ponerAro(
  malla: Malla,
  tramo: Tramo,
  [centro, base]: readonly [number, number],
  adentro: Trazo,
  afuera: Trazo,
  grosor: number,
  vuelo: number,
  color: number,
): void {
  const { u, n } = tramo;
  const cerrado = base > 0;
  const bajar = (trazo: Trazo) =>
    trazo.map(([x, y], i) => [x, i === 0 || i === trazo.length - 1 ? -grosor : y] as const);
  const borde = cerrado ? bajar(afuera) : afuera;
  const p = ([lado, alto]: Trazo[number], d: number) =>
    ubicar(tramo, centro - lado, base + alto, d);
  for (const [i, b] of borde.entries()) {
    const antes = i > 0 || !cerrado ? i - 1 : borde.length - 1;
    const [a, c, d] = [borde[antes], adentro[antes], adentro[i]];
    if (!a || !c || !d) continue;
    malla.cuadro(p(a, vuelo), p(b, vuelo), p(d, vuelo), p(c, vuelo), [n.x, 0, n.z], color);
    const [lado, sube] = [a[1] - b[1], b[0] - a[0]];
    const canto: Vector = [-u.x * lado, sube, -u.z * lado];
    malla.cuadro(p(a, 0), p(a, vuelo), p(b, vuelo), p(b, 0), canto, color);
  }
}

/** Una forma con su cara y, si tiene grosor, sus cantos. Con `dorso` también se ve por detrás. */
export function ponerTrazo(
  malla: Malla,
  tramo: Tramo,
  [centro, base]: readonly [number, number],
  trazo: Trazo,
  [d0, d1]: Rango,
  color: number,
  dorso = false,
): void {
  const { u, n } = tramo;
  // Prestado de la planta: `x` va a lo largo del muro y `z` es la altura.
  const [borde = []] = orientar([trazo.map(([x, z]): Punto => ({ x, z }))]);
  const p = ({ x, z }: Punto, d: number) => ubicar(tramo, centro - x, base + z, d);
  for (const [a, b, c] of triangular([borde], [])) {
    if (!a || !b || !c) continue;
    malla.triangulo(p(a, d1), p(b, d1), p(c, d1), [n.x, 0, n.z], color);
    if (dorso) malla.triangulo(p(a, d0), p(b, d0), p(c, d0), [-n.x, 0, -n.z], color);
  }
  if (d0 === d1) return;
  for (const [a, b] of ladosDe(borde as Anillo)) {
    // Lo que se apoya en el piso no se ve por debajo.
    if (base + a.z <= 0 && base + b.z <= 0) continue;
    const lado = b.z - a.z;
    const canto: Vector = [-u.x * lado, a.x - b.x, -u.z * lado];
    malla.cuadro(p(a, d0), p(a, d1), p(b, d1), p(b, d0), canto, color);
  }
}

function ponerRelieve(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  { base, alto, vuelo, borde, denticulos, color }: De<'relieve'>,
  { muro }: Colores,
): void {
  const tono = color ?? muro;
  if (borde) {
    const centro = (s0 + s1) / 2;
    const [ancho, fondo] = [s1 - s0 - borde * 2, base > 0 ? base + borde : 0];
    const hueco = trazarVano('recto', ancho, base + alto - borde - fondo);
    const afuera = trazarVano('recto', s1 - s0, base + alto - fondo);
    ponerAro(malla, tramo, [centro, fondo], hueco, afuera, borde, vuelo, tono);
  } else {
    const alturas = [base, base + alto] as const;
    ponerCaja(malla, tramo, [s0, s1], alturas, [0, vuelo], tono, { abajo: base > 0 });
  }
  if (!denticulos) return;
  const cantidad = Math.floor((s1 - s0) / DIENTE.cada);
  for (let i = 0; i < cantidad; i++) {
    const s = s0 + ((i + 0.5) / cantidad) * (s1 - s0);
    const lados = [s - DIENTE.ancho / 2, s + DIENTE.ancho / 2] as const;
    const alturas = [base - DIENTE.alto, base] as const;
    ponerCaja(malla, tramo, lados, alturas, [0, vuelo * 0.6], tono, { arriba: false });
  }
}

function ponerRemate(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, puntos, vuelo, color }: De<'silueta'>,
  { muro }: Colores,
): void {
  ponerTrazo(malla, tramo, [centro, base], puntos, [-FONDO_SILUETA, vuelo], color ?? muro, true);
}

/** Las proporciones son las de una columna toscana. */
function ponerColumna(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { ancho, base, alto, pedestal = 0, separacion }: De<'columna'>,
  { muro, piedra }: Colores,
): void {
  const radio = ancho / 2;
  const cuello = radio * 0.87;
  const pie = base + pedestal;
  const tope = base + alto;
  const { u } = tramo;
  const [x, , z] = ubicar(tramo, centro, 0, separacion);
  const entera = separacion > 0;
  const giro = {
    suave: true,
    // Media columna: de un lado del muro al otro, pasando por la calle.
    inicio: entera ? 0 : Math.atan2(-u.z, -u.x),
    vuelta: entera ? 1 : 0.5,
  };
  const girar = (perfil: readonly (readonly [number, number])[], color: number) =>
    malla.revolucion([x, 0, z], perfil, entera ? 9 : 4, color, giro);
  const bloque = (mitad: number, alturas: Rango, abajo = true) =>
    ponerCaja(
      malla,
      tramo,
      [centro - mitad, centro + mitad],
      alturas,
      [Math.max(separacion - mitad, 0), separacion + mitad],
      muro,
      { abajo },
    );

  if (pedestal > 0) bloque(radio * 1.5, [base, pie], base > 0);
  const [finDelPie, anillo, capitel] = [
    pie + ancho * 0.24,
    tope - ancho * 0.76,
    tope - ancho * 0.6,
  ];
  const abaco = tope - ancho * 0.22;
  girar(
    [
      [radio * 1.25, pie],
      [radio, finDelPie],
    ],
    piedra,
  );
  girar(
    [
      [radio, finDelPie],
      [cuello, anillo],
    ],
    muro,
  );
  girar(
    [
      [cuello, anillo],
      [radio, capitel],
    ],
    piedra,
  );
  girar(
    [
      [radio, capitel],
      [radio * 1.2, abaco],
    ],
    muro,
  );
  bloque(radio * 1.25, [abaco, tope]);
}

/** Marca las 3 en punto. */
function ponerReloj(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, radio }: De<'reloj'>,
  { hierro, muro }: Colores,
): void {
  const { n } = tramo;
  const cara: Vector = [n.x, 0, n.z];
  ponerAbanico(malla, tramo, centro, base, radio * 1.07, 0.12, Math.PI * 2, 24, hierro);
  ponerAbanico(malla, tramo, centro, base, radio, 0.14, Math.PI * 2, 24, muro);
  /** Una raya que sale del centro. El ángulo cero son las 12 y crece como las agujas. */
  const raya = (angulo: number, [r0, r1]: Rango, mitad: number, fuera: number) => {
    const p = (r: number, lado: number) =>
      ubicar(
        tramo,
        centro - Math.sin(angulo) * r - Math.cos(angulo) * lado,
        base + Math.cos(angulo) * r - Math.sin(angulo) * lado,
        fuera,
      );
    malla.cuadro(p(r0, -mitad), p(r1, -mitad), p(r1, mitad), p(r0, mitad), cara, hierro);
  };
  for (let hora = 0; hora < 12; hora++) {
    raya((hora / 12) * Math.PI * 2, [radio * 0.74, radio * 0.94], radio * 0.045, 0.16);
  }
  raya(0, [-radio * 0.12, radio * 0.68], radio * 0.045, 0.18);
  raya(Math.PI / 2, [-radio * 0.12, radio * 0.48], radio * 0.06, 0.18);
}
