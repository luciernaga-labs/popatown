import { crearProyeccion, engrosar, type Punto, repartirSuelo, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { FRENTE_DEL_COLEGIO } from './carrera-11.ts';

const partes = repartirSuelo(popayan, crearProyeccion(popayan.origen));
type Parte = (typeof partes)[number];

/** Metros. De ahí para arriba no es un corte sino otra cuadra con su propio andén: la más corta tiene 86. */
const CORTE = 40;
const PASO = 0.25;
/** Metros a los que se mira el andén desde la calzada: pasa el bordillo y cae en la primera baldosa. */
const ADENTRO = 0.45;
const EMBALDOSADOS = /^(losa|losa-grande|baldosa-.+|concreto-con-juntas)$/;

// Por cuadros: buscar cada punto en la ciudad entera tarda demasiado.
const CUADRO = 8;
const celda = (metros: number) => Math.floor(metros / CUADRO);
const porCuadro = new Map<string, Map<Parte, (readonly Punto[])[]>>();
for (const parte of partes) {
  for (const anillo of parte.anillos) {
    const [xs, zs] = [anillo.map(({ x }) => x), anillo.map(({ z }) => z)];
    // El suelo que rodea la ciudad ocupa todos los cuadros.
    if (parte.superficie === 'base') continue;
    for (let x = celda(Math.min(...xs)); x <= celda(Math.max(...xs)); x++) {
      for (let z = celda(Math.min(...zs)); z <= celda(Math.max(...zs)); z++) {
        const suyas = porCuadro.get(`${x},${z}`) ?? new Map<Parte, (readonly Punto[])[]>();
        suyas.set(parte, [...(suyas.get(parte) ?? []), anillo]);
        porCuadro.set(`${x},${z}`, suyas);
      }
    }
  }
}
/** Un hueco es otro anillo: cuenta si el punto queda en un número impar de ellos. */
const pisoEn = (p: Punto) =>
  [...(porCuadro.get(`${celda(p.x)},${celda(p.z)}`) ?? [])].find(
    ([, anillos]) => anillos.filter((anillo) => rodea(anillo, p)).length % 2 === 1,
  )?.[0];

const esCalle = (piso: Parte | undefined) =>
  piso?.superficie === 'calzada' || piso?.superficie === 'bordillo';
const clase = (piso: Parte | undefined) => {
  if (piso?.dibujo && EMBALDOSADOS.test(piso.dibujo.cual)) return 'baldosa';
  return piso?.superficie === 'anden' && !piso.dibujo && piso.color === undefined ? 'liso' : 'otro';
};

/** Lo que se pisa a lo largo de un contorno cerrado, a cada paso. */
function alrededor(anillo: readonly Punto[]) {
  return anillo.flatMap((a, i) => {
    const b = anillo[(i + 1) % anillo.length] ?? a;
    const pasos = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / PASO);
    return Array.from({ length: pasos }, (_, k) => {
      const parte = k / pasos;
      const en = { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
      return { en, piso: pisoEn(en) };
    });
  });
}

function cortesDe(anillo: readonly Punto[]) {
  const pasos = alrededor(anillo).map(({ en, piso }) => ({ en, clase: clase(piso) }));
  // Empieza donde cambia el piso: si no, el primer pedazo saldría partido en dos.
  const cambia = pasos.findIndex((paso, i) => i > 0 && paso.clase !== pasos[i - 1]?.clase);
  if (cambia < 0) return [];
  const tramos: { clase: string; en: Punto; largo: number }[] = [];
  for (const paso of [...pasos.slice(cambia), ...pasos.slice(0, cambia)]) {
    const ultimo = tramos.at(-1);
    if (ultimo?.clase === paso.clase) ultimo.largo += PASO;
    else tramos.push({ ...paso, largo: PASO });
  }
  return tramos.filter(
    ({ clase: suya, largo }, i) =>
      suya === 'liso' &&
      largo > PASO * 2 &&
      largo < CORTE &&
      tramos.at(i - 1)?.clase === 'baldosa' &&
      tramos[(i + 1) % tramos.length]?.clase === 'baldosa',
  );
}

test('ningún andén de baldosa tiene un pedazo liso en la mitad', () => {
  // Engrosar el borde de la calzada deja una línea limpia dentro del andén: el borde solo a ratos se devuelve.
  const bordes = partes
    .filter(({ superficie }) => superficie === 'calzada')
    .flatMap(({ anillos }) => anillos.map((anillo) => [...anillo, ...anillo.slice(0, 1)]));
  const cortes = engrosar(bordes, ADENTRO * 2, 'rectas').flatMap(cortesDe);
  expect(
    cortes.map(({ en, largo }) => `${largo} m en ${en.x.toFixed(1)}, ${en.z.toFixed(1)}`),
  ).toEqual([]);
});

/** Los pisos de la acera del colegio, del muro a tres metros, desde la esquina hasta esos metros. */
function pisosDelColegio(hasta: number) {
  const [[ax, az], [bx, bz]] = FRENTE_DEL_COLEGIO;
  const largo = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / largo, (bz - az) / largo];
  const pisos = new Set<string>();
  for (let avance = 0.2; avance < largo + hasta; avance += 0.2) {
    for (let afuera = 0.1; afuera < 3; afuera += 0.1) {
      const piso = pisoEn({ x: ax + ux * avance + uz * afuera, z: az + uz * avance - ux * afuera });
      if (!esCalle(piso)) pisos.add(piso?.dibujo?.cual ?? 'liso');
    }
  }
  return [...pisos];
}

test('frente al colegio Hogar Madre de Dios hay un solo piso de muro a muro', () => {
  expect(pisosDelColegio(0)).toEqual(['losa']);
});

test('el andén de la Casa de la Moneda no pasa a la acera del colegio', () => {
  expect(pisosDelColegio(6)).not.toContain('baldosa-de-surcos');
});
