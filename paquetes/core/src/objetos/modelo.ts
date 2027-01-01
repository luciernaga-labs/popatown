import type { Medida, Pieza, Tonos } from '../ciudad/contrato.ts';
import { cruz, Malla, type Punta, sumar } from '../malla/malla.ts';
import { unitario } from './follaje.ts';

type Forma<F extends Pieza['forma']> = Extract<Pieza, { forma: F }>;

/**
 * Si la pieza se ve igual por los dos lados. Con `tonos` no: la cara que mira al cielo lleva otro color que la que mira
 * al piso.
 */
export const esHoja = (pieza: Pieza) => pieza.forma === 'lamina' && !pieza.desde && !pieza.tonos;

/**
 * Convierte las piezas en triángulos, con el pie del modelo en el origen. Con `deUnaCara`, a las hojas no se les pone el
 * revés: es para un material que pinte los dos lados.
 */
export function armar(piezas: readonly Pieza[], deUnaCara = false): Malla {
  const malla = new Malla();
  for (const pieza of piezas) {
    if (pieza.forma === 'caja') ponerCaja(malla, pieza);
    else if (pieza.forma === 'torno') ponerTorno(malla, pieza);
    else if (pieza.forma === 'tubo') ponerTubo(malla, pieza);
    else if (pieza.forma === 'casco') ponerCasco(malla, pieza);
    else ponerLamina(malla, pieza, deUnaCara && esHoja(pieza));
  }
  return malla;
}

function ponerCaja(malla: Malla, { centro, medidas, tapa, color }: Forma<'caja'>): void {
  const [cx, cy, cz] = centro;
  const [ancho, alto, fondo] = medidas;
  const [anchoArriba, fondoArriba] = tapa ?? [ancho, fondo];
  const esquinas = (y: number, a: number, f: number): [Medida, Medida, Medida, Medida] => [
    [cx - a / 2, y, cz - f / 2],
    [cx + a / 2, y, cz - f / 2],
    [cx + a / 2, y, cz + f / 2],
    [cx - a / 2, y, cz + f / 2],
  ];
  const abajo = esquinas(cy - alto / 2, ancho, fondo);
  const arriba = esquinas(cy + alto / 2, anchoArriba, fondoArriba);
  malla.bloques.push([abajo, arriba]);
  malla.cuadro(...abajo, [0, -1, 0], color);
  malla.cuadro(...arriba, [0, 1, 0], color);
  const lados: readonly Medida[] = [
    [0, 0, -1],
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
  ];
  for (const [i, afuera] of lados.entries()) {
    const j = (i + 1) % 4;
    const [a, b, c, d] = [abajo[i], abajo[j], arriba[j], arriba[i]];
    if (a && b && c && d) malla.cuadro(a, b, c, d, afuera, color);
  }
}

function ponerCasco(malla: Malla, { cortes, color }: Forma<'casco'>): void {
  const centros = cortes.map(centroDe);
  for (const [j, corte] of cortes.entries()) {
    const [centro, otro] = [centros[j], centros[j === 0 ? 1 : j - 1]];
    const [a] = corte;
    if (!centro || !otro || !a) continue;
    if (j === 0 || j === cortes.length - 1) {
      const afuera = sumar(centro, otro, -1);
      for (const [i, b] of corte.entries()) {
        const c = corte[i + 1];
        if (i > 0 && c) malla.triangulo(a, b, c, afuera, color);
      }
    }
    const antes = cortes[j - 1];
    if (!antes) continue;
    malla.bloques.push([antes, corte]);
    for (const [i, d] of corte.entries()) {
      const k = (i + 1) % corte.length;
      const [e, f, g] = [antes[i], antes[k], corte[k]];
      if (!e || !f || !g) continue;
      const afuera = sumar(centroDe([d, e, f, g]), centroDe([centro, otro]), -1);
      malla.cuadro(e, f, g, d, afuera, color);
    }
  }
}

const centroDe = (puntos: readonly Medida[]): Medida =>
  puntos.reduce<Medida>((suma, punto) => sumar(suma, punto, 1 / puntos.length), [0, 0, 0]);

function ponerTorno(malla: Malla, { pie, perfil, lados, color }: Forma<'torno'>): void {
  const subido = perfil.map(([radio, y]) => [radio, y + pie[1]] as const);
  // Medio lado de giro deja una cara, y no una esquina, hacia el frente.
  malla.revolucion(pie, subido, lados, color, { suave: lados > 4, inicio: Math.PI / lados });
}

interface Aro {
  readonly centro: Medida;
  readonly radio: number;
  /** Cuánto mira la superficie a lo largo del tubo: -1 en la punta inicial y 1 en la final. */
  readonly inclinacion: number;
  readonly eje: Medida;
}

function ponerTubo(malla: Malla, { puntos, lados, redondo, color, tonos }: Forma<'tubo'>): void {
  const medios = puntos.map(([centro, radio], i): Aro => {
    const antes = puntos[i - 1]?.[0] ?? centro;
    const despues = puntos[i + 1]?.[0] ?? centro;
    const junto = Math.hypot(...sumar(despues, antes, -1)) < 1e-6;
    const eje: Medida = junto ? [0, 1, 0] : unitario(sumar(despues, antes, -1));
    return { centro, radio, inclinacion: 0, eje };
  });
  const [primero, ultimo] = [medios[0], medios.at(-1)];
  if (!primero || !ultimo) return;
  const vueltas = redondo ? Math.max(1, Math.floor(lados / 4)) : 0;
  const punta = (aro: Aro, lado: 1 | -1) =>
    Array.from({ length: vueltas }, (_, i): Aro => {
      const angulo = (((i + 1) / vueltas) * Math.PI) / 2;
      const inclinacion = Math.sin(angulo) * lado;
      return {
        ...aro,
        centro: sumar(aro.centro, aro.eje, aro.radio * inclinacion),
        radio: aro.radio * Math.cos(angulo),
        inclinacion,
      };
    });
  const aros = [...punta(primero, -1).reverse(), ...medios, ...punta(ultimo, 1)];

  let u: Medida = Math.abs(primero.eje[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const filas = aros.map(({ centro, radio, inclinacion, eje }) => {
    // Cada aro sigue el giro del anterior: así el tubo no se tuerce en las curvas.
    u = unitario(sumar(u, eje, -(u[0] * eje[0] + u[1] * eje[1] + u[2] * eje[2])));
    const v = cruz(eje, u);
    const recto = Math.sqrt(Math.max(0, 1 - inclinacion ** 2));
    return Array.from({ length: lados }, (_, k): Punta => {
      const angulo = ((k + 0.5) / lados) * Math.PI * 2;
      const lado = sumar(
        [u[0] * Math.cos(angulo), u[1] * Math.cos(angulo), u[2] * Math.cos(angulo)],
        v,
        Math.sin(angulo),
      );
      const hacia = unitario(sumar(sumar([0, 0, 0], lado, recto), eje, inclinacion));
      return { en: sumar(centro, lado, radio), hacia, color: tenir(color, tonos, hacia[1]) };
    });
  });
  coser(malla, filas, color, true);
  for (const [j, fila] of filas.entries()) {
    const antes = filas[j - 1];
    if (antes) malla.bloques.push([antes.map(({ en }) => en), fila.map(({ en }) => en)]);
  }
}

function ponerLamina(
  malla: Malla,
  { filas, color, tonos, desde }: Forma<'lamina'>,
  deUnaCara: boolean,
): void {
  const caras = desde ? [caraDeAfuera(filas, desde)] : deUnaCara ? [1] : [1, -1];
  for (const cara of caras) {
    const puntas = filas.map((fila, j) =>
      fila.map((en, i): Punta => {
        const ancho = sumar(fila[i + 1] ?? en, fila[i - 1] ?? en, -1);
        const alto = sumar(filas[j + 1]?.[i] ?? en, filas[j - 1]?.[i] ?? en, -1);
        const hacia = unitario(sumar([0, 0, 0], cruz(ancho, alto), cara));
        return { en, hacia, color: tenir(color, tonos, hacia[1]) };
      }),
    );
    coser(malla, puntas, color, false);
  }
}

/** Cuál de las dos caras de una lámina le da la espalda a ese punto. */
function caraDeAfuera(filas: readonly (readonly Medida[])[], desde: Medida): 1 | -1 {
  let suma = 0;
  for (const [j, arriba] of filas.entries()) {
    const abajo = filas[j - 1];
    for (const [i, a] of (abajo ?? []).entries()) {
      const [b, c] = [abajo?.[i + 1], arriba[i]];
      if (!b || !c) continue;
      const [x, y, z] = cruz(sumar(b, a, -1), sumar(c, a, -1));
      const [dx, dy, dz] = sumar(a, desde, -1);
      suma += x * dx + y * dy + z * dz;
    }
  }
  return suma < 0 ? -1 : 1;
}

/** Une cada fila de puntas con la siguiente. */
function coser(
  malla: Malla,
  filas: readonly (readonly Punta[])[],
  color: number,
  cerrada: boolean,
): void {
  for (const [j, arriba] of filas.entries()) {
    const abajo = filas[j - 1];
    if (!abajo) continue;
    const cuantos = cerrada ? abajo.length : abajo.length - 1;
    for (let i = 0; i < cuantos; i++) {
      const k = (i + 1) % abajo.length;
      const [a, b, c, d] = [abajo[i], abajo[k], arriba[k], arriba[i]];
      if (!a || !b || !c || !d) continue;
      malla.trianguloSuave([a, b, c], color);
      malla.trianguloSuave([a, c, d], color);
    }
  }
}

/** `altura` va de -1, si la superficie mira al piso, a 1, si mira al cielo. */
function tenir(color: number, tonos: Tonos | undefined, altura: number): number {
  if (!tonos) return color;
  const hacia = altura > 0 ? tonos.arriba : tonos.abajo;
  const parte = Math.abs(altura);
  const canal = (corrimiento: number) => {
    const [a, b] = [(color >> corrimiento) & 255, (hacia >> corrimiento) & 255];
    return Math.round(a + (b - a) * parte) << corrimiento;
  };
  return canal(16) | canal(8) | canal(0);
}
