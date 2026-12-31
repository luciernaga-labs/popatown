import {
  crearAzar,
  crearProyeccion,
  crearTerreno,
  type PuntaDeRevestimiento,
  type Revestimiento,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';
import { ANCHO_DEL_RIO, coordenada, type Metros, NIVEL_DEL_AGUA, RIO } from './humilladero.ts';
import { ANCHO_AL_OCCIDENTE, TRAMOS } from './ladera-del-reloj.ts';

// Las orillas del río Molino. El agua se corta a plomo contra el terreno: estos taludes de tierra y pasto bajan desde
// ese borde y dejan el cauce más angosto y disparejo. Cuánto entra cada uno es estimado.

const { terrenoEn } = crearTerreno(terreno, crearProyeccion(ORIGEN));
const PASTO = 0x788a56;
const BARRO = 0x6d6350;
/** Metros entre dos quiebres de la orilla. */
const PASO = 2.2;
/** Metros que se deja libre en cada punta, donde el agua pasa bajo un puente o se cierra. */
const EN_LA_PUNTA = 0.4;

interface Quiebre {
  readonly en: Metros;
  /** Hacia un lado del río. */
  readonly n: Metros;
  readonly s: number;
}

/** El eje partido en pasos parejos, sin saltarse sus esquinas. */
function partir(eje: readonly Metros[]): Quiebre[] {
  let s = 0;
  return eje.flatMap(([x, z], i): Quiebre[] => {
    const [antes, despues] = [eje[i - 1] ?? ([x, z] as const), eje[i + 1]];
    const [dx, dz] = [(despues ?? [x, z])[0] - antes[0], (despues ?? [x, z])[1] - antes[1]];
    const largo = Math.hypot(dx, dz);
    // En una esquina va por la mitad del ángulo, igual que el borde del agua.
    const esquina: Quiebre = { en: [x, z], n: [-dz / largo, dx / largo], s };
    if (!despues) return [esquina];
    const [tx, tz] = [despues[0] - x, despues[1] - z];
    const tramo = Math.hypot(tx, tz);
    const partes = Math.max(Math.round(tramo / PASO), 1);
    const inicio = s;
    s += tramo;
    return [
      esquina,
      ...Array.from({ length: partes - 1 }, (_, k): Quiebre => {
        const parte = (k + 1) / partes;
        return {
          en: [x + tx * parte, z + tz * parte],
          n: [-tz / tramo, tx / tramo],
          s: inicio + tramo * parte,
        };
      }),
    ];
  });
}

function taludes(id: string, eje: readonly Metros[], ancho: number, agua: number): Revestimiento[] {
  const quiebres = partir(eje);
  const largo = quiebres.at(-1)?.s ?? 0;
  return ([1, -1] as const).flatMap((lado) => {
    const azar = crearAzar(1, 'orilla', `${id}-${lado}`);
    const columnas = quiebres.map(({ en: [x, z], n, s }) => {
      const cierra = Math.min(s, largo - s) < EN_LA_PUNTA ? 0.35 : 1;
      const entra = (0.75 + azar() * 0.75) * cierra;
      const a = (lejos: number): Metros => [x + n[0] * lejos * lado, z + n[1] * lejos * lado];
      // Un poco afuera, para que el pasto de arriba le quede encima y no se vea una rendija.
      const [borde, medio, pie] = [
        a(ancho / 2 + 0.06),
        a(ancho / 2 - entra * 0.55),
        a(ancho / 2 - entra),
      ];
      const cima = terrenoEn({ x: borde[0], z: borde[1] });
      const quiebre = agua + (cima - agua) * (0.42 + azar() * 0.2);
      const punta = (en: Metros, altura: number, baja: number): PuntaDeRevestimiento => ({
        en: coordenada(en),
        altura,
        enDibujo: [s, baja],
      });
      return [
        punta(pie, agua - 0.12, 0),
        punta(medio, quiebre, 0.8),
        punta(borde, cima, 1.7),
      ] as const;
    });
    // Desde el agua, la fila corre de izquierda a derecha.
    const enOrden = lado > 0 ? columnas.toReversed() : columnas;
    const fila = (i: 0 | 1 | 2) => enOrden.map((columna) => columna[i]);
    const suyo = `orilla-${id}-${lado > 0 ? 'a' : 'b'}`;
    return [
      { id: `${suyo}-1`, filas: [fila(0), fila(1)], color: BARRO, dibujo: 'mamposteria' },
      { id: `${suyo}-2`, filas: [fila(1), fila(2)], color: PASTO, dibujo: 'cesped-tupido' },
    ];
  });
}

export const revestimientosDelMolino: readonly Revestimiento[] = [
  // La punta del oriente se angosta sola: ahí no cabe un talud.
  ...taludes('molino-1', RIO.slice(0, -2), ANCHO_DEL_RIO, NIVEL_DEL_AGUA),
  ...TRAMOS.flatMap(({ eje, cota }, i) =>
    taludes(`molino-${i + 2}`, eje, ANCHO_AL_OCCIDENTE, cota),
  ),
];
