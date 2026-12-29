import type { Estilo } from '../ciudad/contrato.ts';
import { cuantosOvalos, OVALO, PASAMANOS } from '../ciudad/ovalos.ts';
import type { Malla } from '../malla/malla.ts';
import { ponerCaja, type Rango, type Tramo, ubicar } from './tramo.ts';
import type { De } from './trazo.ts';

const LOSA = 0.16;
/** Molduras bajo la losa, de arriba abajo: qué parte del vuelo salen y cuánto se recogen a cada lado. */
const MENSULA = { alto: 0.14, escalones: [[0.7, 0.15] as const, [0.4, 0.3] as const] };
const BALAUSTRE = { lado: 0.12, cada: 0.23, pasamanos: 0.1 };
/** Un barrote es una lámina que mira a la calle: de cerca se lee igual y cuesta la quinta parte. */
const BARROTE = { ancho: 0.035, cada: 0.2, pasamanos: PASAMANOS };
/** `delante` la separa de la hoja cuando va dentro de un vano hundido. */
const ROMBO = { ancho: 0.2, alto: 0.33, barra: 0.025, delante: 0.04 };

/** `exenta` es la que no tiene nada detrás, y por eso se ve también por ese lado. */
export function ponerBaranda(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  baranda: De<'baranda'>,
  exenta: boolean,
  { hierro, piedra }: Estilo['colores'],
): void {
  const { ancho, base, vuelo, material } = baranda;
  const lados = [centro - ancho / 2, centro + ancho / 2] as const;
  if (vuelo > 0) ponerLosa(malla, tramo, lados, base, baranda, piedra);
  if (material === 'rombos') ponerRombos(malla, tramo, lados, baranda, hierro);
  else if (material !== 'balaustres') ponerHierro(malla, tramo, lados, baranda, hierro);
  else ponerBalaustres(malla, tramo, lados, baranda, exenta, piedra);
}

function ponerLosa(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  base: number,
  { vuelo, mensula }: De<'baranda'>,
  color: number,
): void {
  const abajo = base - LOSA;
  ponerCaja(malla, tramo, [s0 - 0.05, s1 + 0.05], [abajo, base], [0, vuelo + 0.05], color);
  if (!mensula) return;
  for (const [i, [parte, recogido]] of MENSULA.escalones.entries()) {
    const tope = abajo - i * MENSULA.alto;
    const alturas = [tope - MENSULA.alto, tope] as const;
    const caras = { arriba: false };
    ponerCaja(
      malla,
      tramo,
      [s0 + recogido, s1 - recogido],
      alturas,
      [0, vuelo * parte],
      color,
      caras,
    );
  }
}

function ponerBalaustres(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  { ancho, base, alto, vuelo, cantidad, sinPasamanos }: De<'baranda'>,
  exenta: boolean,
  color: number,
): void {
  const { lado, cada, pasamanos } = BALAUSTRE;
  const tope = base + alto - (sinPasamanos ? 0 : pasamanos);
  const frente = [vuelo - lado, vuelo] as const;
  const cuantos = cantidad ?? Math.max(1, Math.round(ancho / cada));
  const poner = (s: number, d: number, hacia: Hacia) =>
    ponerBalaustre(malla, tramo, [s, d], [base, tope], hacia, exenta, color);
  for (let i = 0; i < cuantos; i++) {
    poner(s0 + ((i + 0.5) / cuantos) * ancho, vuelo - lado / 2, [0, 1]);
  }
  const aLosLados = Math.max(0, Math.round(vuelo / cada) - 1);
  for (const [s, hacia] of [[s0 + lado / 2, -1] as const, [s1 - lado / 2, 1] as const]) {
    for (let i = 0; i < aLosLados; i++) {
      poner(s, ((i + 0.5) / aLosLados) * (vuelo - lado), [hacia, 0]);
    }
  }
  if (sinPasamanos) return;
  const alturas = [tope, base + alto] as const;
  ponerCaja(malla, tramo, [s0, s1], alturas, frente, color, { atras: exenta, puntas: vuelo > 0 });
  if (vuelo <= lado) return;
  for (const lados of [[s0, s0 + lado] as const, [s1 - lado, s1] as const]) {
    ponerCaja(malla, tramo, lados, alturas, [0, vuelo - lado], color);
  }
}

/** Hacia dónde mira, a lo largo del muro y hacia la calle. */
type Hacia = readonly [largo: number, fuera: number];

/** Una caja girada, con la arista al frente. Le basta con dos caras, y una tercera si se ve por detrás. */
function ponerBalaustre(
  malla: Malla,
  tramo: Tramo,
  [s, d]: readonly [number, number],
  [y0, y1]: Rango,
  [ds, dd]: Hacia,
  exenta: boolean,
  color: number,
): void {
  const { u, n } = tramo;
  const medio = BALAUSTRE.lado / 2;
  const punta = (largo: number, fuera: number) =>
    [s + (ds * fuera - dd * largo) * medio, d + (dd * fuera + ds * largo) * medio] as const;
  const [izquierda, arista, derecha] = [punta(-1, 0), punta(0, 1), punta(1, 0)];
  const poner = (a: typeof arista, b: typeof arista, [largo, fuera]: Hacia) =>
    malla.cuadro(
      ubicar(tramo, a[0], y0, a[1]),
      ubicar(tramo, a[0], y1, a[1]),
      ubicar(tramo, b[0], y1, b[1]),
      ubicar(tramo, b[0], y0, b[1]),
      [u.x * largo + n.x * fuera, 0, u.z * largo + n.z * fuera],
      color,
    );
  poner(izquierda, arista, [ds + dd, dd - ds]);
  poner(arista, derecha, [ds - dd, dd + ds]);
  if (exenta) poner(derecha, izquierda, [-ds, -dd]);
}

/** Barras en las dos diagonales, cortadas contra los cuatro lados de la reja. */
function ponerRombos(
  malla: Malla,
  tramo: Tramo,
  [s0]: Rango,
  { ancho, base, alto, cantidad }: De<'baranda'>,
  color: number,
): void {
  const { n } = tramo;
  const columnas = cantidad ?? Math.max(1, Math.round(ancho / ROMBO.ancho));
  const filas = Math.max(1, Math.round((alto * ROMBO.ancho * columnas) / (ROMBO.alto * ancho)));
  // `x` y `y` se cuentan en rombos. El grosor de la barra se descuenta para que no se meta en el marco.
  const libre = ancho - ROMBO.barra;
  const p = (x: number, y: number, corrido: number) =>
    ubicar(tramo, s0 + (x / columnas) * libre + corrido, base + (y / filas) * alto, ROMBO.delante);
  for (let i = 1; i < columnas + filas; i++) {
    const [x0, x1] = [Math.max(0, i - filas), Math.min(columnas, i)];
    for (const enY of [(x: number) => i - x, (x: number) => filas - i + x]) {
      const [y0, y1] = [enY(x0), enY(x1)];
      malla.cuadro(
        p(x0, y0, 0),
        p(x0, y0, ROMBO.barra),
        p(x1, y1, ROMBO.barra),
        p(x1, y1, 0),
        [n.x, 0, n.z],
        color,
      );
    }
  }
}

/** Un aro alargado: media vuelta arriba, media abajo y los dos costados rectos. */
function ponerOvalo(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  [abajo, arriba]: Rango,
  fuera: number,
  color: number,
): void {
  const { radio, barra } = OVALO;
  const vuelta = [
    ...[0, 1, 2, 3].map((i) => [(i * Math.PI) / 3, arriba - radio] as const),
    ...[3, 4, 5, 6].map((i) => [(i * Math.PI) / 3, abajo + radio] as const),
  ];
  const punta = ([angulo, y]: readonly [number, number], r: number) =>
    ubicar(tramo, centro + Math.cos(angulo) * r, y + Math.sin(angulo) * r, fuera);
  let antes = vuelta.at(-1);
  for (const punto of vuelta) {
    if (antes) {
      malla.cuadro(
        punta(antes, radio - barra),
        punta(antes, radio),
        punta(punto, radio),
        punta(punto, radio - barra),
        [tramo.n.x, 0, tramo.n.z],
        color,
      );
    }
    antes = punto;
  }
}

function ponerHierro(
  malla: Malla,
  tramo: Tramo,
  [s0, s1]: Rango,
  { ancho, base, alto, vuelo, cantidad, material }: De<'baranda'>,
  color: number,
): void {
  const { u, n } = tramo;
  const { ancho: grueso, cada, pasamanos } = BARROTE;
  const [bajo, tope] = [base + alto - pasamanos, base + alto];
  const p = (s: number, y: number, d: number) => ubicar(tramo, s, y, d);
  const conOvalos = material === 'ovalos';
  if (conOvalos) {
    const ovalos = cantidad ?? cuantosOvalos(ancho);
    for (let i = 0; i < ovalos; i++) {
      ponerOvalo(malla, tramo, s0 + ((i + 0.5) / ovalos) * ancho, [base, bajo], vuelo, color);
    }
  }
  // Con óvalos solo quedan los dos postes de las puntas.
  const cuantos = conOvalos ? 2 : (cantidad ?? Math.max(1, Math.round(ancho / cada))) + 1;
  for (let i = 0; i < cuantos; i++) {
    const s = s0 + (i / (cuantos - 1)) * (ancho - grueso);
    const t = s + grueso;
    malla.cuadro(
      p(s, base, vuelo),
      p(s, bajo, vuelo),
      p(t, bajo, vuelo),
      p(t, base, vuelo),
      [n.x, 0, n.z],
      color,
    );
  }
  const fuera = [vuelo - pasamanos, vuelo] as const;
  ponerCaja(malla, tramo, [s0, s1], [bajo, tope], fuera, color, { abajo: false, puntas: false });
  const aLosLados = Math.round(vuelo / cada);
  for (const [s, hacia] of [[s0, -1] as const, [s1, 1] as const]) {
    const lateral = (alturas: Rango, [d0, d1]: Rango) =>
      malla.cuadro(
        p(s, alturas[0], d0),
        p(s, alturas[1], d0),
        p(s, alturas[1], d1),
        p(s, alturas[0], d1),
        [u.x * hacia, 0, u.z * hacia],
        color,
      );
    for (let i = 1; i < aLosLados; i++) {
      const d = (i / aLosLados) * vuelo;
      lateral([base, bajo], [d, d + grueso]);
    }
    if (vuelo > 0) lateral([bajo, tope], [0, vuelo]);
  }
}
