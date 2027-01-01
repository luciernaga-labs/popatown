import type { Ciudad, Edificio, Estilo } from '../ciudad/contrato.ts';
import { Malla, type Vector } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { Apoyos } from './apoyo.ts';
import { centroDe } from './detalle.ts';
import { conDetalles, partir } from './partes.ts';
import { ubicar } from './tramo.ts';

/** La aguja de un reloj. Va aparte del muro porque gira con la hora. */
export interface Manecilla {
  /** Apunta a las 12: `x` va a la derecha de quien mira, `y` hacia arriba y `z` hacia la calle. */
  readonly malla: Malla;
  /** El eje donde gira. */
  readonly centro: Vector;
  /** Hacia dónde queda la calle. */
  readonly n: Punto;
  /** Las horas que tarda en dar la vuelta. */
  readonly horas: number;
}

/** Metros del muro a la aguja: por delante de los números. */
const DELANTE = 0.18;
const AFUERA: Vector = [0, 0, 1];
/** Lados de la mitad de la media luna, y del botón del centro. */
const LADOS = { luna: 3, boton: 8 };

/** Las agujas de todos los relojes de la ciudad. */
export const reunirManecillas = (
  { edificios, estilo }: Pick<Ciudad, 'edificios' | 'estilo'>,
  proyeccion: Proyeccion,
  apoyos: Apoyos,
): Manecilla[] =>
  edificios.flatMap((edificio) =>
    tieneReloj(edificio)
      ? manecillasDe(edificio, estilo, proyeccion, apoyos(edificio.id).base)
      : [],
  );

/** Radianes que ha girado a esa hora, como las agujas. */
export const giroDeLaHora = ({ horas }: Pick<Manecilla, 'horas'>, hora: number): number =>
  ((hora % horas) / horas) * Math.PI * 2;

/** Partir un edificio cuesta: solo se hace con los pocos que tienen reloj. */
const tieneReloj = ({ fachada }: Edificio) =>
  [fachada, ...(fachada?.cuerpos ?? [])].some((acabado) =>
    acabado?.frentes.some(({ detalles = [] }) => detalles.some(({ tipo }) => tipo === 'reloj')),
  );

const manecillasDe = (
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
  piso: number,
): Manecilla[] =>
  partir(edificio, estilo, proyeccion).flatMap((parte) => {
    const { hierro } = { ...estilo.colores, ...parte.acabado?.colores };
    return conDetalles(parte).flatMap(({ tramo, detalles }) =>
      detalles.flatMap((detalle) => {
        if (detalle.tipo !== 'reloj') return [];
        const { en, base, radio, agujas = 2 } = detalle;
        const formas =
          agujas === 1
            ? [{ horas: 12, malla: sola(radio, hierro) }]
            : [
                { horas: 1, malla: palo(radio, 0.6, 0.03, hierro) },
                { horas: 12, malla: palo(radio, 0.44, 0.045, hierro) },
              ];
        return en.flatMap((puesto) => {
          const centro = ubicar(tramo, centroDe(tramo, puesto), base + piso, DELANTE);
          return formas.map((forma) => ({ ...forma, centro, n: tramo.n }));
        });
      }),
    );
  });

/** Los puntos de una aguja, en partes del radio. */
const enRadios =
  (radio: number) =>
  (x: number, y: number): Vector => [x * radio, y * radio, 0];

function palo(radio: number, largo: number, mitad: number, color: number): Malla {
  const malla = new Malla();
  const p = enRadios(radio);
  malla.cuadro(p(-mitad, -0.12), p(mitad, -0.12), p(mitad, largo), p(-mitad, largo), AFUERA, color);
  return malla;
}

/** Una sola aguja, la de las horas: punta de lanza, botón en el centro y media luna en la cola. */
function sola(radio: number, color: number): Malla {
  const malla = new Malla();
  const p = enRadios(radio);
  malla.cuadro(p(-0.02, -0.46), p(0.02, -0.46), p(0.02, 0.47), p(-0.02, 0.47), AFUERA, color);
  malla.triangulo(p(-0.09, 0.48), p(0.09, 0.48), p(0, 0.62), AFUERA, color);
  malla.triangulo(p(-0.09, 0.48), p(0.09, 0.48), p(0, 0.42), AFUERA, color);
  const enElBoton = (i: number) => {
    const angulo = (i / LADOS.boton) * Math.PI * 2;
    return p(Math.cos(angulo) * 0.07, Math.sin(angulo) * 0.07);
  };
  for (let i = 0; i < LADOS.boton; i++) {
    malla.triangulo(p(0, 0), enElBoton(i), enElBoton(i + 1), AFUERA, color);
  }
  // Los cuernos miran hacia afuera: las dos curvas se juntan en las puntas.
  const enLaLuna = (i: number, fondo: number) => {
    const angulo = (i / LADOS.luna) * (Math.PI / 2);
    return p(Math.sin(angulo) * 0.13, -0.58 + Math.cos(angulo) * fondo);
  };
  for (let i = -LADOS.luna; i < LADOS.luna; i++) {
    malla.cuadro(
      enLaLuna(i, 0.13),
      enLaLuna(i + 1, 0.13),
      enLaLuna(i + 1, 0.06),
      enLaLuna(i, 0.06),
      AFUERA,
      color,
    );
  }
  return malla;
}
