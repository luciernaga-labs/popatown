import { MAXIMO_DE_GRUPOS as CANALES } from '../ciudad/limites.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { FocoPuesto } from './focos.ts';

/** Qué tan abierto es el círculo de luz: a esta parte del radio ya bajó a un tercio. */
const ABERTURA = 0.3;
/** Puntos por lado que aguanta cualquier tarjeta gráfica. Una ciudad más grande queda con puntos más grandes. */
const MAXIMO_DE_PUNTOS = 2048;
/** Las sumas se guardan por cuadritos de estos puntos por lado, y solo donde llega la luz: es una parte pequeña. */
const LOSA = 32;
/** Cuántas veces el radio del foco se cuenta la altura desde su pie y no desde el terreno. */
const ALCANCE_DEL_PIE = 1.6;

/** Un rectángulo del piso partido en puntos iguales. */
export interface Cuadricula {
  readonly ancho: number;
  readonly alto: number;
  /** Metros por punto. */
  readonly paso: number;
  /** La esquina del noroccidente, en metros. */
  readonly esquina: Punto;
}

/** La cuadrícula más pequeña donde cabe toda la luz, con una orilla negra. */
export function medirCuadricula(focos: readonly FocoPuesto[], metrosPorPunto: number): Cuadricula {
  const alumbran = focos.filter(({ fuerza }) => fuerza > 0);
  if (alumbran.length === 0) return { ancho: 1, alto: 1, paso: 1, esquina: { x: 0, z: 0 } };
  const borde = (eje: 'x' | 'z', lado: 1 | -1) =>
    lado * Math.max(...alumbran.map(({ en, radio }) => lado * en[eje] + radio));
  const [x, z] = [borde('x', -1), borde('z', -1)];
  const [oriente, sur] = [borde('x', 1) - x, borde('z', 1) - z];
  const paso = Math.max(metrosPorPunto, Math.max(oriente, sur) / (MAXIMO_DE_PUNTOS - 4));
  return {
    ancho: Math.ceil(oriente / paso) + 4,
    alto: Math.ceil(sur / paso) + 4,
    paso,
    esquina: { x: x - 2 * paso, z: z - 2 * paso },
  };
}

/** Los puntos de la cuadrícula que caen dentro de un círculo, sin la orilla, y a qué parte del radio quedan. */
function enElCirculo(
  { ancho, alto, paso, esquina }: Cuadricula,
  { x, z }: Punto,
  radio: number,
  usar: (i: number, j: number, distancia: number) => void,
): void {
  const desde = (metros: number) => Math.max(Math.ceil(metros / paso - 0.5), 1);
  const hasta = (metros: number, puntos: number) =>
    Math.min(Math.floor(metros / paso - 0.5), puntos - 2);
  const [cx, cz] = [x - esquina.x, z - esquina.z];
  for (let j = desde(cz - radio); j <= hasta(cz + radio, alto); j++) {
    for (let i = desde(cx - radio); i <= hasta(cx + radio, ancho); i++) {
      const distancia = Math.hypot((i + 0.5) * paso - cx, (j + 0.5) * paso - cz) / radio;
      if (distancia < 1) usar(i, j, distancia);
    }
  }
}

const caida = (distancia: number) => (1 + (distancia / ABERTURA) ** 2) ** -1.5 * (1 - distancia);

/**
 * La luz de todos los focos vista desde arriba. Cada grupo usa un canal. Se guarda la raíz: así lo
 * oscuro tiene más tonos y el borde del círculo no se ve por escalones.
 */
export function crearMapa(cuadricula: Cuadricula) {
  const { ancho, alto } = cuadricula;
  const datos = new Uint8Array(ancho * alto * CANALES);
  const losas = new Map<number, Float32Array>();
  const porFila = Math.ceil(ancho / LOSA);
  const pedirLosa = (i: number, j: number): Float32Array => {
    const cual = Math.floor(j / LOSA) * porFila + Math.floor(i / LOSA);
    const guardada = losas.get(cual);
    if (guardada) return guardada;
    const nueva = new Float32Array(LOSA * LOSA * CANALES);
    losas.set(cual, nueva);
    return nueva;
  };
  return {
    datos,
    /** Suma esa parte de la luz del foco, o la quita si es negativa. Solo toca su recuadro. */
    sumar({ en, radio, fuerza }: FocoPuesto, canal: number, parte: number): void {
      if (fuerza === 0) return;
      enElCirculo(cuadricula, en, radio, (i, j, distancia) => {
        const losa = pedirLosa(i, j);
        const suyo = ((j % LOSA) * LOSA + (i % LOSA)) * CANALES + canal;
        const total = (losa[suyo] ?? 0) + caida(distancia) * fuerza * parte;
        losa[suyo] = total;
        datos[(j * ancho + i) * CANALES + canal] = Math.round(
          Math.sqrt(Math.min(Math.max(total, 0), 1)) * 255,
        );
      });
    },
  };
}

/**
 * Desde qué altura se cuenta la luz en cada punto: el terreno y, cerca de un foco, el piso donde él está. Así un
 * farol alumbra igual en lo alto de un puente que en una calle que baja.
 */
export function medirPisos(
  focos: readonly FocoPuesto[],
  cuadricula: Cuadricula,
  terrenoEn: (punto: Punto) => number,
): Float32Array {
  const { ancho, alto, paso, esquina } = cuadricula;
  const pisos = new Float32Array(ancho * alto);
  const pesos = new Float32Array(ancho * alto);
  for (const { en, radio, fuerza, piso } of focos) {
    const sobreElTerreno = piso - terrenoEn(en);
    if (fuerza === 0) continue;
    enElCirculo(cuadricula, en, radio * ALCANCE_DEL_PIE, (i, j, distancia) => {
      const peso = caida(distancia) * fuerza;
      const punto = j * ancho + i;
      pisos[punto] = (pisos[punto] ?? 0) + peso * sobreElTerreno;
      pesos[punto] = (pesos[punto] ?? 0) + peso;
    });
  }
  return pisos.map((suma, punto) => {
    const x = esquina.x + ((punto % ancho) + 0.5) * paso;
    const z = esquina.z + (Math.floor(punto / ancho) + 0.5) * paso;
    const peso = pesos[punto] ?? 0;
    return terrenoEn({ x, z }) + (peso > 0 ? suma / peso : 0);
  });
}
