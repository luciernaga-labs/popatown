import { crearProyeccion, crearRelieve, type Punto, repartirSuelo, restar } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { sinPintura } from './medir.ts';

const proyeccion = crearProyeccion(popayan.origen);
const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);
/** Metros. En la boca de un cruce la calle se puede correr hacia un lado: eso lo mide `continuas.test.ts`. */
const EN_LA_BOCA = 6;
/** De esquina a esquina. */
function sinBocas(eje: readonly Punto[]): Punto[] {
  return eje.filter(
    (p, i) =>
      i === 0 ||
      i === eje.length - 1 ||
      [eje[i - 1], eje[i + 1]].every((otro) => otro && distancia(p, otro) > EN_LA_BOCA),
  );
}
const calles = popayan.vias
  .filter(({ nombre, superficie = 'calzada' }) => nombre && superficie === 'calzada')
  .map(({ id, nombre = '', ancho, trazado }) => ({
    id,
    nombre,
    ancho,
    eje: trazado.map(proyeccion.aMetros),
  }));
const deEsquinaAEsquina = calles.map((calle) => ({ ...calle, eje: sinBocas(calle.eje) }));
/** Dónde dan una curva de verdad, casi todas en las afueras. Las demás van rectas de esquina a esquina. */
const CURVAS = new Set([
  'via-32405482', // Calle 5, al occidente
  'via-32405490', // Carrera 7, hacia el río
  'via-65583228', // Calle 1
  'via-37055303', // Calle 1, al oriente de la carrera 2
  'via-95912873', // Calle 1A
  'via-673991134-norte', // Carrera 4, más al norte de la calle 1
  'via-1199580596', // Carrera 6, en la calle 1
  'via-36979231', // Carrera 2, detrás de la Ermita
  'via-36994979', // Carrera 1
  'via-94967629', // Carrera 1
  'via-350309003', // Carrera 1 Este
  'via-566815062', // Calle 5, después de la Ermita
  'via-833930832', // Calle 2, al oriente
  'via-833933948', // Calle 3, al oriente
  'via-833937862', // Calle 5, al oriente
  'via-713160687', // Carrera 11, en diagonal de la calle 5 a la 4
  'via-556761233', // Carrera 11, al llegar a la calle 5
  'via-1011682605', // Carrera 11, donde se abre en dos calzadas
  'via-1011682606', // Carrera 11, la otra calzada
  'via-39649684', // Carrera 13, en la calle 2
  'via-66334253', // Calle 1, del barrio
  'via-1392345555', // Calle 1, junto al río
  'via-833958161', // Calle 1, entre la avenida y el barrio
  'via-238678497', // Calle 1, la avenida
  'via-556832994', // Calle 1, la otra calzada de la avenida
  'via-172717184', // Calle 1 Bis
  'via-238677951', // Carrera 8, hacia la glorieta
  'via-634794692', // Carrera 6, al llegar a la glorieta
]);
/** Grados. Por debajo no se nota a pie. */
const QUIEBRE = 4.5;
/** Una punta a menos de esto de otra de la misma calle es la misma esquina. */
const MISMA_ESQUINA = 4.5;

const sitio = ({ x, z }: Punto) => `${x.toFixed(0)}, ${z.toFixed(0)}`;
/** Grados que dobla quien va de `a` a `b` y de ahí a `c`. */
const giro = (a: Punto, b: Punto, c: Punto) => {
  const dobla = Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x);
  return (((dobla * 180) / Math.PI + 540) % 360) - 180;
};
/** Cada par de cuadras seguidas de una misma calle, con sus dos puntas y lo que sigue de cada una. */
const empalmes = deEsquinaAEsquina.flatMap((una, i) =>
  deEsquinaAEsquina.slice(i + 1).flatMap((otra) =>
    una.nombre !== otra.nombre
      ? []
      : [una.eje, una.eje.toReversed()].flatMap((a) =>
          [otra.eje, otra.eje.toReversed()].flatMap((b) => {
            const [[puntaA, sigueA], [puntaB, sigueB]] = [a, b];
            return puntaA && sigueA && puntaB && sigueB && distancia(puntaA, puntaB) < MISMA_ESQUINA
              ? [{ una, otra, puntaA, puntaB, sigueA, sigueB }]
              : [];
          }),
        ),
  ),
);

test('cada cuadra empieza justo donde termina la anterior', () => {
  expect(empalmes.length).toBeGreaterThan(60);
  const corridos = empalmes.filter(({ puntaA, puntaB }) => distancia(puntaA, puntaB) > 0.05);
  expect(corridos.map(({ una, puntaA }) => `${una.nombre} en ${sitio(puntaA)}`)).toEqual([]);
});

test('ninguna calle se tuerce, menos en sus curvas de verdad', () => {
  const quiebres = [
    ...deEsquinaAEsquina.flatMap(({ id, nombre, eje }) =>
      eje
        .slice(1, -1)
        .map((b, i) => ({ ids: [id], nombre, a: eje[i] ?? b, b, c: eje[i + 2] ?? b })),
    ),
    ...empalmes.map(({ una, otra, puntaA, sigueA, sigueB }) => ({
      ids: [una.id, otra.id],
      nombre: una.nombre,
      a: sigueA,
      b: puntaA,
      c: sigueB,
    })),
  ].filter(({ ids }) => !ids.some((id) => CURVAS.has(id.replace(/\/\d+$/, ''))));
  const torcidas = quiebres
    .map(({ nombre, a, b, c }) => ({ nombre, b, grados: Math.abs(giro(a, b, c)) }))
    .filter(({ grados }) => grados >= QUIEBRE);
  expect(torcidas.map(({ nombre, b, grados }) => `${nombre} en ${sitio(b)}: ${grados}`)).toEqual(
    [],
  );
});

/** Donde la calzada sí cambia de golpe, medido en fotos. */
const CAMBIAN = [
  'Carrera 11 en -313, -465: se abre en dos calzadas',
  'Carrera 11 en -415, -194: la diagonal sale a la cuadra de la Casa de la Moneda',
  'Carrera 11 en -518, -149: entra a la diagonal de la calle 5 a la 4',
];

test('de una cuadra a la siguiente la calzada cambia a lo sumo un metro por lado', () => {
  const saltos = empalmes.filter(({ una, otra }) => Math.abs(una.ancho - otra.ancho) > 2.01);
  const donde = new Set(saltos.map(({ una, puntaA }) => `${una.nombre} en ${sitio(puntaA)}`));
  expect([...donde].sort()).toEqual(CAMBIAN.map((cual) => cual.replace(/:.*/, '')));
});

test('en el centro el bordillo no da escalones, menos donde una casa se sale', () => {
  /** El dentado del bordillo que sigue a una casa salida no cuenta: las casas no se mueven. */
  const PEGADO_A_UNA_CASA = 0.6;
  const casas = popayan.edificios.map(({ contorno }) => contorno.map(proyeccion.aMetros));
  const calzada = repartirSuelo(sinPintura(popayan), proyeccion)
    .filter(({ superficie }) => superficie === 'calzada')
    .flatMap(({ anillos }) => anillos);
  // Restarles nada las une.
  const escalones = restar(calzada, []).flatMap((anillo) =>
    anillo.flatMap((a, i) => {
      const [antes, b, despues] = [i - 1, i + 1, i + 2].map(
        (k) => anillo[(k + anillo.length) % anillo.length] ?? a,
      );
      if (!antes || !b || !despues || Math.hypot(a.x, a.z) > 270) return [];
      const largo = distancia(a, b);
      const [entra, sale] = [giro(antes, a, b), giro(a, b, despues)];
      const [menor, mayor] = [Math.abs(entra), Math.abs(sale)].sort((p, q) => p - q);
      // Un giro casi completo es una aguja sin área: no se dibuja.
      const esEscalon =
        largo > 0.45 && largo < 2 && entra * sale < 0 && (menor ?? 0) > 25 && (mayor ?? 0) < 150;
      const pegado = () =>
        casas.some((casa) => [a, b].some((p) => lejania(casa, p) < PEGADO_A_UNA_CASA));
      return esEscalon && !pegado() ? [`${sitio(a)}: ${largo.toFixed(2)} m`] : [];
    }),
  );
  // En la esquina del parque la calzada se encuentra con la piedra, que va a ras.
  expect(escalones).toEqual(['-27, -67: 0.60 m']);
});

test('las calles suben parejo: ni caen de lado ni cambian de pendiente de golpe', () => {
  const relieve = crearRelieve(popayan, proyeccion);
  const PASO = 2;
  const bruscas = calles.flatMap(({ nombre, ancho, eje }) =>
    eje.slice(1).flatMap((b, i) => {
      const a = eje[i] ?? b;
      const largo = distancia(a, b);
      const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
      const alto = (avance: number, lado: number) =>
        relieve.terrenoEn({
          x: a.x + u.x * avance - u.z * lado,
          z: a.z + u.z * avance + u.x * lado,
        });
      const medio = ancho / 2 + 1;
      return Array.from({ length: Math.floor(largo / PASO) }, (_, k) => k * PASO)
        .filter((avance) => {
          const deLado = Math.abs(alto(avance, medio) - alto(avance, -medio)) / (medio * 2);
          const cambio =
            Math.abs(alto(avance + PASO, 0) - 2 * alto(avance, 0) + alto(avance - PASO, 0)) / PASO;
          return deLado > 0.055 || cambio > 0.06;
        })
        .map((avance) => `${nombre} en ${sitio({ x: a.x + u.x * avance, z: a.z + u.z * avance })}`);
    }),
  );
  expect(bruscas).toEqual([]);
});

/** Metros de un punto al borde de la casa. */
function lejania(anillo: readonly Punto[], { x, z }: Punto): number {
  return Math.min(
    ...anillo.map((a, i) => {
      const b = anillo[(i + 1) % anillo.length] ?? a;
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const avance = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.max(0, Math.min(1, avance));
      return Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    }),
  );
}
