import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { proyeccion } from '../pruebas/ciudad.ts';
import { parteEn } from '../pruebas/piso.ts';
import { senalesEscolares } from './calle-4-escolar.ts';
import { senalesDeLaCalle4 } from './calle-4-occidente.ts';
import { senalesDeLaCarrera6 } from './carrera-6.ts';
import { senalesDeLasCalles } from './pavimento.ts';

const { aMetros } = proyeccion;
const senales = [
  senalesDeLasCalles,
  senalesEscolares,
  senalesDeLaCalle4,
  senalesDeLaCarrera6,
].flatMap((pintar) => {
  const suyas = pintar(popayan.vias);
  if (suyas.length === 0) throw new Error(`${pintar.name} no pinta nada`);
  return suyas.map(({ id, contorno }) => ({ id, contorno: contorno.map(aMetros) }));
});

test('ninguna señal se sale de la calzada', () => {
  const salidas = senales.flatMap(({ id, contorno }) => {
    const adentro = parteEn(contorno, 'calzada');
    return adentro > 0.97 ? [] : [`${id}: ${Math.round(adentro * 100)} % en la calzada`];
  });
  expect(salidas).toEqual([]);
});

test.each([
  ['flecha-calle-4-1', 'via-673991252'],
  ['flecha-calle-4-carrera-10-1', 'via-172705870/2'],
])('%s apunta hacia donde van los carros', (flecha, calle) => {
  const via = popayan.vias.find(({ id }) => id === calle);
  const [desde, hasta] = (via?.trazado ?? []).map(aMetros);
  const [punta, cuello] = senales.find(({ id }) => id === flecha)?.contorno ?? [];
  if (!desde || !hasta || !punta || !cuello) throw new Error('Falta la calle o su flecha');
  expect(via?.transito?.sentido).toBe('ida');
  expect(
    (punta.x - cuello.x) * (hasta.x - desde.x) + (punta.z - cuello.z) * (hasta.z - desde.z),
  ).toBeGreaterThan(0);
});
