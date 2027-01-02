import { Matrix4, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import type { Medida, ModeloDeVehiculo, Pieza } from '../ciudad/contrato.ts';
import { enReposo } from '../transito/gesto.ts';
import { acomodarParte, movilesDe, voltear } from './aparejo.ts';

const piezas: readonly Pieza[] = [
  { forma: 'caja', centro: [0, 0, 0], medidas: [1, 1, 1], color: 0xffffff },
];
const manubrio = { pasa: [0, 0.3, 0.7], inclinacion: 0.35, fijas: piezas } as const;
const brazo = {
  hombro: [0.2, 1.35, -0.1],
  codo: [0.35, 1.1, 0.1],
  mano: [0.3, 1.05, 0.35],
} as const;
const con = (matriz: Matrix4, [x, y, z]: Medida) => new Vector3(x, y, z).applyMatrix4(matriz);
const alVoltear = (timon: number) => {
  const matriz = new Matrix4();
  voltear(matriz, manubrio, timon);
  return matriz;
};

describe.each([-0.5, -0.2, 0, 0.2, 0.5])('con el timón en %d', (timon) => {
  const voltea = alVoltear(timon);

  test('la mano va con el manubrio y el brazo no se estira ni se suelta', () => {
    const parte = (va: 'brazo' | 'antebrazo') =>
      acomodarParte(
        new Matrix4(),
        { partes: [], brazos: [brazo] },
        { va, piezas, cual: 0 },
        enReposo(),
        voltea,
      );
    const [arriba, abajo] = [parte('brazo'), parte('antebrazo')];
    expect(con(abajo, brazo.mano).distanceTo(con(voltea, brazo.mano))).toBeLessThan(0.01);
    expect(con(arriba, brazo.codo).distanceTo(con(abajo, brazo.codo))).toBeLessThan(0.01);
    expect(con(arriba, brazo.hombro).distanceTo(new Vector3(...brazo.hombro))).toBeLessThan(0.08);
  });

  test('la llanta de adelante voltea con él, hacia donde dobla, y la de atrás no', () => {
    const rodaje = {
      radio: 0.3,
      brazos: 5,
      ruedas: [
        { centro: [0, 0.3, 0.7], dobla: true, piezas },
        { centro: [0, 0.3, -0.6], piezas },
      ],
    } as const;
    const cerca = { fijas: [], pintadas: [], luces: [], manubrio, rodaje };
    const modelo: ModeloDeVehiculo = { cerca, lejos: cerca, pinturas: [0] };
    const quieta = new Matrix4();
    const andar = { carroceria: quieta, rodante: quieta, voltea, gesto: { ...enReposo(), timon } };
    const frentes = movilesDe(modelo)
      .slice(-2)
      .map(({ poner }) => {
        const matriz = poner(new Matrix4(), andar);
        return con(matriz, [0, 0, 1]).sub(con(matriz, [0, 0, 0]));
      });
    // Con el frente en +z, la derecha es -x.
    expect(Math.sign(Math.round((frentes[0]?.x ?? 0) * 100)) + 0).toBe(-Math.sign(timon) + 0);
    expect(frentes[1]?.x).toBeCloseTo(0);
  });
});
