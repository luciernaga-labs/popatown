import type { Hoja, PiezaDeHoja } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import type { Gasto } from './desgaste.ts';
import type { Tramo } from './tramo.ts';
import type { De } from './trazo.ts';

/** Lo que lleva la primera hoja en lugar de su gasto; las demás siguen hacia abajo. El vidrio es -1. */
const PRIMERA = -2;
/** Una cara mira al frente si se tuerce menos que esto. Los cantos del vano no llevan dibujo. */
const DE_FRENTE = 0.9;

/** Una hoja con dibujo, ya en la malla y antes de subir a su altura. */
export interface HojaPuesta {
  readonly modelo: string;
  /** Sus vértices en la malla, con los cantos del vano. */
  readonly desde: number;
  readonly hasta: number;
  readonly tramo: Tramo;
  readonly centro: number;
  readonly base: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Anota la hoja que se acaba de poner. Si no lleva dibujo o nadie pidió la lista, no hace nada. */
export function anotarHoja(
  hojas: HojaPuesta[] | undefined,
  { posiciones }: Malla,
  desde: number,
  tramo: Tramo,
  centro: number,
  { hoja, base, ancho, alto }: Pick<De<'vano'>, 'hoja' | 'base' | 'ancho' | 'alto'>,
): void {
  if (!hojas || !hoja) return;
  const hasta = posiciones.length / 3;
  hojas.push({ modelo: hoja, desde, hasta, tramo, centro, base, ancho, alto });
}

/**
 * Cambia el gasto de cada hoja por su sitio en el dibujo, de 0 a 1 de izquierda a derecha y de abajo arriba, y por
 * cuál dibujo lleva. Va después de `medirGasto` y con la malla ya en su altura: la parte de la puerta que baja a buscar
 * el piso queda bajo cero y repite el borde, sin estirar los tableros.
 */
export function marcarHojas(
  { largo, alto: altos, parte }: Gasto,
  { posiciones, normales }: Malla,
  hojas: readonly HojaPuesta[],
  modelos: readonly string[],
  apoyo: number,
): void {
  for (const { modelo, desde, hasta, tramo, centro, base, ancho, alto } of hojas) {
    const cual = modelos.indexOf(modelo);
    if (cual < 0) continue;
    const { origen, u, n } = tramo;
    for (let i = desde; i < hasta; i++) {
      const mira = (normales[i * 3] ?? 0) * n.x + (normales[i * 3 + 2] ?? 0) * n.z;
      if (mira < DE_FRENTE) continue;
      const x = (posiciones[i * 3] ?? 0) - origen.x;
      const z = (posiciones[i * 3 + 2] ?? 0) - origen.z;
      // `u` va hacia la izquierda de quien mira.
      largo[i] = 0.5 - (x * u.x + z * u.z - centro) / ancho;
      altos[i] = ((posiciones[i * 3 + 1] ?? 0) - apoyo - base) / alto;
      parte[i] = PRIMERA - cual;
    }
  }
}

/** Puntos de cada dibujo. En una puerta corriente son unos 5 mm por punto. */
export const PUNTOS_DE_HOJA = { ancho: 256, alto: 512 } as const;

/** La claridad que deja el color igual, en un byte. Es lineal, para que al achicarse promedie bien. */
export const NEUTRO_DE_HOJA = 110;

/** Metros del chaflán de un tablero y de la sombra que dejan el dintel y las jambas. */
const CHAFLAN = 0.035;
const SOMBRA = { dintel: 0.3, jamba: 0.07 } as const;
/** Cuánto aclara u oscurece cada cara, con la luz de arriba. */
const LUZ = {
  arriba: 0.28,
  abajo: 2.1,
  izquierda: 0.5,
  derecha: 1.5,
  fondo: 0.95,
  ranura: 0.1,
  dintel: 0.4,
  jamba: 0.65,
} as const;
const CLARIDAD = { menos: 0.05, mas: 255 / NEUTRO_DE_HOJA } as const;

/**
 * Pinta una hoja de puerta o ventana, de abajo arriba y de izquierda a derecha. Dos bytes por punto: la claridad, donde
 * `NEUTRO_DE_HOJA` deja el color igual, y cuánto hay del segundo color. En promedio no aclara ni oscurece: de lejos la
 * hoja se ve del color que trae.
 */
export function pintarHoja({ ancho, alto, piezas }: Hoja): Uint8Array {
  const { ancho: columnas, alto: filas } = PUNTOS_DE_HOJA;
  const claridad = new Float32Array(columnas * filas).fill(1);
  const otro = new Float32Array(columnas * filas);
  const punto = { x: ancho / columnas, y: alto / filas };
  for (const pieza of piezas) pintarPieza(pieza, { claridad, otro, columnas, filas, punto });

  let suma = 0;
  let peso = 0;
  for (let i = 0; i < claridad.length; i++) {
    const madera = 1 - (otro[i] ?? 0);
    const x = ((i % columnas) + 0.5) * punto.x;
    const y = (Math.floor(i / columnas) + 0.5) * punto.y;
    const sombra =
      subir(LUZ.dintel, (alto - y) / SOMBRA.dintel) *
      subir(LUZ.jamba, Math.min(x, ancho - x) / SOMBRA.jamba);
    claridad[i] = (claridad[i] ?? 1) * sombra;
    suma += (claridad[i] ?? 1) * madera;
    peso += madera;
  }
  const parejo = suma > 0 ? peso / suma : 1;
  const datos = new Uint8Array(claridad.length * 2);
  for (let i = 0; i < claridad.length; i++) {
    const una = Math.min(Math.max((claridad[i] ?? 1) * parejo, CLARIDAD.menos), CLARIDAD.mas);
    datos[i * 2] = Math.round(una * NEUTRO_DE_HOJA);
    datos[i * 2 + 1] = Math.round((otro[i] ?? 0) * 255);
  }
  return datos;
}

/** De `desde` en el borde a uno, sin quiebre. */
const subir = (desde: number, parte: number) => {
  const t = Math.min(Math.max(parte, 0), 1);
  return desde + (1 - desde) * t * (2 - t);
};

interface Lienzo {
  readonly claridad: Float32Array;
  readonly otro: Float32Array;
  readonly columnas: number;
  readonly filas: number;
  /** Metros que mide un punto. */
  readonly punto: { readonly x: number; readonly y: number };
}

function pintarPieza(
  { tipo, en: [x0, y0, ancho, alto], redonda = false }: PiezaDeHoja,
  { claridad, otro, columnas, filas, punto }: Lienzo,
): void {
  const [x1, y1] = [x0 + ancho, y0 + alto];
  const desdeI = Math.max(Math.floor(x0 / punto.x) - 1, 0);
  const hastaI = Math.min(Math.ceil(x1 / punto.x) + 1, columnas);
  const desdeJ = Math.max(Math.floor(y0 / punto.y) - 1, 0);
  const hastaJ = Math.min(Math.ceil(y1 / punto.y) + 1, filas);
  for (let j = desdeJ; j < hastaJ; j++) {
    const y = (j + 0.5) * punto.y;
    for (let i = desdeI; i < hastaI; i++) {
      const x = (i + 0.5) * punto.x;
      const cubre = redonda
        ? cubrirRedonda((x - x0) / ancho - 0.5, (y - y0) / alto - 0.5, ancho / punto.x)
        : cubrirLado(x, x0, x1, punto.x) * cubrirLado(y, y0, y1, punto.y);
      if (cubre <= 0) continue;
      const donde = j * columnas + i;
      const [antes, habia] = [claridad[donde] ?? 1, otro[donde] ?? 0];
      if (tipo === 'otro') {
        claridad[donde] = antes + (1 - antes) * cubre;
        otro[donde] = habia + (1 - habia) * cubre;
        continue;
      }
      const tono = tipo === 'ranura' ? LUZ.ranura : tonoDeTablero(x - x0, x1 - x, y - y0, y1 - y);
      claridad[donde] = antes + (tono - antes) * cubre;
      otro[donde] = habia * (1 - cubre);
    }
  }
}

/** Qué parte del punto cae entre los dos bordes: así las líneas no salen con dientes. */
const cubrirLado = (x: number, x0: number, x1: number, punto: number) =>
  Math.max(Math.min(x1, x + punto / 2) - Math.max(x0, x - punto / 2), 0) / punto;

const cubrirRedonda = (x: number, y: number, puntos: number) =>
  Math.min(Math.max((0.5 - Math.hypot(x, y)) * puntos + 0.5, 0), 1);

/** Hundido: arriba queda en sombra y abajo recibe la luz. */
function tonoDeTablero(izquierda: number, derecha: number, abajo: number, arriba: number): number {
  const cerca = Math.min(izquierda, derecha, abajo, arriba);
  if (cerca >= CHAFLAN) return LUZ.fondo;
  if (cerca === arriba) return LUZ.arriba;
  if (cerca === abajo) return LUZ.abajo;
  return cerca === izquierda ? LUZ.izquierda : LUZ.derecha;
}
