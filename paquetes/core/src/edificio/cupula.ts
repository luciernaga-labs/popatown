import type { Cupula, Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerCaja, type Tramo } from './tramo.ts';
import { ponerTrazo, trazarVano } from './trazo.ts';

type Colores = Estilo['colores'];
type Perfil = readonly (readonly [radio: number, y: number])[];

/** Altura de la curva y del remate, en radios, cuando la receta no las trae. */
const CURVA = 1.05;
const REMATE = 0.8;
const LADOS = 24;
const PASOS_CURVA = 5;
const ALTO_CORNISA = 0.4;
/** Metros. */
const COSTILLA = { ancho: 0.4, vuelo: 0.06 };
/** Metros que las ventanas y su marco salen del muro. */
const SALIENTE = { marco: 0.05, hueco: 0.1 };

const topeCurva = ({ radio, arranque, tope }: Cupula) => tope ?? arranque + radio * CURVA;

const topeCupula = (cupula: Cupula) =>
  cupula.linterna?.hasta ?? topeCurva(cupula) + cupula.radio * REMATE;

/** `base` es la altura del edificio: de ahí sale, por dentro del techo. */
export function ponerCupula(
  malla: Malla,
  cupula: Cupula,
  base: number,
  colores: Colores,
  proyeccion: Proyeccion,
): void {
  const { centro, radio, arranque, tambor, costillas, linterna } = cupula;
  const eje = proyeccion.aMetros(centro);
  const tope = topeCurva(cupula);
  const ventanas = tambor?.ventanas ?? 0;
  // Cada ventana necesita el centro de una cara, o el muro curvo la partiría.
  const caras = ventanas > 0 ? Math.ceil(LADOS / ventanas) : 1;
  const lados = ventanas > 0 ? ventanas * caras : LADOS;
  const girar = (perfil: Perfil) =>
    malla.revolucion([eje.x, 0, eje.z], perfil, lados, colores.muro, { suave: true });

  const cornisa = tambor?.radio ?? radio * 1.08;
  const pared = cornisa * 0.93;
  const bajoCornisa = arranque - ALTO_CORNISA;
  girar([
    ...(tambor
      ? ([
          [cornisa, base],
          [cornisa, tambor.desde],
          [pared, tambor.desde + ALTO_CORNISA],
        ] as const)
      : ([[pared, base]] as const)),
    [pared, bajoCornisa],
    [cornisa, bajoCornisa],
    [cornisa, arranque],
    [radio, arranque],
  ]);

  const cuello = linterna ? linterna.radio * 1.25 : radio * 0.16;
  const curva = Array.from({ length: PASOS_CURVA + 1 }, (_, i) => {
    const angulo = (i / PASOS_CURVA) * Math.acos(cuello / radio);
    return [Math.cos(angulo) * radio, arranque + Math.sin(angulo) * (tope - arranque)] as const;
  });
  girar(curva);

  if (costillas) {
    const { cantidad, par = 0 } = costillas;
    const vuelta = COSTILLA.ancho / radio / (Math.PI * 2);
    const corrido = par / 2 / radio / (Math.PI * 2);
    const puestos = Array.from({ length: cantidad }, (_, i) => i / cantidad);
    for (const puesto of par ? puestos.flatMap((p) => [p - corrido, p + corrido]) : puestos) {
      malla.revolucion(
        [eje.x, 0, eje.z],
        curva.map(([r, y]) => [r + COSTILLA.vuelo, y + COSTILLA.vuelo]),
        1,
        costillas.color,
        { suave: true, inicio: (puesto - vuelta / 2) * Math.PI * 2, vuelta },
      );
    }
  }

  if (tambor) {
    const alto = bajoCornisa - tambor.desde - ALTO_CORNISA;
    const marco = alto * 0.07;
    const hueco = trazarVano('arco', alto * 0.36, alto * 0.72);
    const borde = trazarVano('arco', alto * 0.36 + marco * 2, alto * 0.72 + marco * 2);
    const y = tambor.desde + ALTO_CORNISA + alto * 0.12;
    for (let i = 0; i < ventanas; i++) {
      const cara = i * caras + Math.floor(caras / 2) + 0.5;
      const angulo = (cara / lados) * Math.PI * 2;
      const muro = caraEn(eje, pared * Math.cos(Math.PI / lados), angulo);
      const { piedra, carpinteria } = colores;
      const poner = (trazo: typeof hueco, base: number, fuera: number, color: number) =>
        ponerTrazo(malla, muro, [0, base], trazo, [fuera, fuera], color);
      poner(borde, y - marco, SALIENTE.marco, piedra);
      poner(hueco, y, SALIENTE.hueco, carpinteria);
      // Entre ventana y ventana, una ménsula que sostiene la cornisa.
      const entre = caraEn(eje, pared * 0.98, angulo + Math.PI / ventanas);
      ponerCaja(
        malla,
        entre,
        [-0.22, 0.22],
        [y, bajoCornisa],
        [0, cornisa - pared * 0.98],
        colores.muro,
        { arriba: false },
      );
    }
  }

  if (linterna) ponerLinterna(malla, eje, linterna, curva.at(-1)?.[1] ?? tope, colores);
  else {
    girar([
      [cuello, tope],
      [cuello, tope + radio * 0.3],
      [0.05, tope + radio * 0.55],
      [0, topeCupula(cupula)],
    ]);
  }
}

function ponerLinterna(
  malla: Malla,
  eje: Punto,
  { radio, lados, hasta }: NonNullable<Cupula['linterna']>,
  desde: number,
  colores: Colores,
): void {
  const alto = hasta - desde;
  const y = (parte: number) => desde + alto * parte;
  const perfil: Perfil = [
    [radio * 1.25, y(0)],
    [radio, y(0.1)],
    [radio, y(0.5)],
    [radio * 1.35, y(0.5)],
    [radio * 1.35, y(0.55)],
    [radio * 0.3, y(0.73)],
    [0, hasta],
  ];
  malla.revolucion([eje.x, 0, eje.z], perfil, lados, colores.muro);
  const hueco = trazarVano('arco', radio * Math.sin(Math.PI / lados), alto * 0.33);
  const { hueco: fuera } = SALIENTE;
  for (let i = 0; i < lados; i++) {
    const cara = caraEn(eje, radio * Math.cos(Math.PI / lados), ((i + 0.5) / lados) * Math.PI * 2);
    ponerTrazo(malla, cara, [0, y(0.12)], hueco, [fuera, fuera], colores.carpinteria);
  }
}

/** Un muro sin largo, tangente al círculo en ese ángulo, para poner algo en su centro. */
function caraEn({ x, z }: Punto, radio: number, angulo: number): Tramo {
  const n = { x: Math.cos(angulo), z: Math.sin(angulo) };
  return {
    origen: { x: x + n.x * radio, z: z + n.z * radio },
    u: { x: -n.z, z: n.x },
    n,
    largo: 0,
  };
}
