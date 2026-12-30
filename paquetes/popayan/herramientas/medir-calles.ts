import { popayan } from '../src/index.ts';
import { type CuadraMedida, medirCalles } from '../src/suelo/medir.ts';

/**
 * Mide las calles como se dibujan, de la peor a la mejor. Uso: `pnpm calles`, o `pnpm calles 20` para ver
 * solo las veinte peores. Sale en Markdown, para pegarla en un informe.
 */
const cuantas = Number(process.argv[2] ?? Number.POSITIVE_INFINITY);
const { cuadras, empalmes } = medirCalles(popayan);

/** Metros. Con menos, dos personas no se cruzan. */
const ANGOSTO = 0.7;
/** Metros. Con menos no se pasa sin bajarse a la calzada. */
const SIN_PASO = 0.5;
/** Una más corta es la entrada de un cruce doble. */
const LARGO_MINIMO = 20;

const deUnLado = ({ paradas }: CuadraMedida, cual: 'izquierda' | 'derecha') => {
  const andenes = paradas.flatMap((parada) => parada[cual]?.anden ?? []);
  const medio = andenes.reduce((suma, anden) => suma + anden, 0) / (andenes.length || 1);
  return {
    texto: andenes.length > 0 ? `${Math.min(...andenes).toFixed(2)} / ${medio.toFixed(2)}` : '—',
    angostos: andenes.filter((anden) => anden < ANGOSTO).length,
    sinPaso: andenes.filter((anden) => anden < SIN_PASO).length,
    diente: Math.max(
      0,
      ...paradas.map((parada, i) => {
        const [aqui, sigue] = [parada[cual], paradas[i + 1]?.[cual]];
        return aqui && sigue ? Math.abs(aqui.borde - sigue.borde) : 0;
      }),
    ),
    casas: paradas.flatMap((parada) => {
      const { anden = ANGOSTO, casa } = parada[cual] ?? {};
      return anden < SIN_PASO && casa ? [casa] : [];
    }),
  };
};

const filas = cuadras
  .filter(({ largo }) => largo > LARGO_MINIMO)
  .map((cuadra) => {
    const [izquierda, derecha] = [deUnLado(cuadra, 'izquierda'), deUnLado(cuadra, 'derecha')];
    const suyos = empalmes.filter(({ cuadras: dos }) => dos.includes(cuadra));
    const mayor = (cual: 'giro' | 'corrido' | 'pendiente') =>
      Math.max(0, ...suyos.map((empalme) => empalme[cual]));
    const calzadas = cuadra.paradas.flatMap(({ izquierda: a, derecha: b }) =>
      a && b ? [a.borde + b.borde] : [],
    );
    const angostos = izquierda.angostos + derecha.angostos;
    const sinPaso = izquierda.sinPaso + derecha.sinPaso;
    const diente = Math.max(izquierda.diente, derecha.diente);
    const { x, z } = { x: (cuadra.a.x + cuadra.b.x) / 2, z: (cuadra.a.z + cuadra.b.z) / 2 };
    return {
      // Lo primero es poder caminar. Lo demás solo se ve.
      nota: angostos + 2 * sinPaso + 15 * diente + 2 * mayor('giro'),
      celdas: [
        `${cuadra.nombre}, ${cuadra.entre.join(' a ')}`,
        `${x.toFixed(0)}, ${z.toFixed(0)}`,
        calzadas.length > 0 ? Math.min(...calzadas).toFixed(1) : '—',
        izquierda.texto,
        derecha.texto,
        angostos,
        sinPaso,
        diente.toFixed(2),
        `${mayor('giro').toFixed(1)}°`,
        mayor('corrido').toFixed(1),
        `${(mayor('pendiente') * 100).toFixed(1)} %`,
        [...new Set([...izquierda.casas, ...derecha.casas])].join(', '),
      ],
    };
  })
  .toSorted((a, b) => b.nota - a.nota);

const columnas = [
  'Cuadra',
  'Mitad (x, z)',
  'Calzada mínima',
  'Andén izquierdo (mínimo / medio)',
  'Andén derecho (mínimo / medio)',
  `Metros de andén con menos de ${ANGOSTO}`,
  `Con menos de ${SIN_PASO}`,
  'Diente mayor del bordillo',
  'Gira en el cruce',
  'Se corre en el cruce',
  'Cambio de pendiente',
  'Casas que muerden',
];
console.log(`| ${columnas.join(' | ')} |\n|${'---|'.repeat(columnas.length)}`);
for (const { celdas } of filas.slice(0, cuantas)) console.log(`| ${celdas.join(' | ')} |`);
const total = (cual: number) => filas.reduce((suma, { celdas }) => suma + Number(celdas[cual]), 0);
console.log(
  `\n${filas.length} cuadras. Andén con menos de ${ANGOSTO} m: ${total(5)} m; con menos de ${SIN_PASO}: ${total(6)} m.`,
);
