import type { Carga, Contadores } from '@popatown/core/escena';

/** Un cuadro de más de 50 ms se siente como un salto. */
const SALTO = 50;
/** Tiempo del cuadro lento (p95) hasta el que se ve fluido o aceptable, en milisegundos. */
const FLUIDO = 20;
// A 30 cuadros por segundo parejos el p95 ronda los 34,2 ms: todavía no se traba.
const ACEPTABLE = 36;
/** Parte de la velocidad que se puede perder antes de decir que el celular se calentó. */
const PERDIDA = 0.2;

/** Lo que pasó mientras se mostraba una vista. Todo en milisegundos, un dato por cuadro. */
export interface Muestra {
  readonly nombre: string;
  /** Tiempo entre un cuadro y el siguiente. */
  readonly intervalos: readonly number[];
  /** Tiempo que el procesador gastó preparando cada cuadro. */
  readonly trabajo: readonly number[];
  readonly contadores: Contadores;
}

/** Momentos desde que se pidió la página, en milisegundos. */
export interface Llegada {
  readonly pagina: number;
  /** Cuando terminó de bajar el código. */
  readonly bajado: number;
  /** Cuando el código terminó de leerse y correr, con los datos de la ciudad. */
  readonly evaluado: number;
  /** Lo que viajó por la red. Casi nada si el navegador ya lo tenía guardado. */
  readonly kilobytes: number;
}

export interface Medicion {
  readonly vistas: readonly Muestra[];
  /** El mismo pedazo de recorrido, al comienzo y al final: la diferencia es el calor. */
  readonly calor: { readonly antes: readonly number[]; readonly despues: readonly number[] };
  readonly llegada: Llegada;
  readonly primerDibujo: number;
  /** El bloqueo más largo al cargar. No todos los navegadores lo dicen. */
  readonly bloqueo?: number;
  readonly navegador: string;
}

export interface Ritmo {
  readonly porSegundo: number;
  readonly mediana: number;
  readonly p95: number;
  readonly mayor: number;
  readonly saltos: number;
}

/** El valor que deja por debajo a esa parte de la lista. */
export function percentil(valores: readonly number[], parte: number): number {
  const orden = valores.toSorted((a, b) => a - b);
  return orden[Math.max(Math.ceil(orden.length * parte) - 1, 0)] ?? 0;
}

export function medirRitmo(intervalos: readonly number[]): Ritmo {
  const total = intervalos.reduce((suma, ms) => suma + ms, 0);
  return {
    porSegundo: total ? (intervalos.length * 1000) / total : 0,
    mediana: percentil(intervalos, 0.5),
    p95: percentil(intervalos, 0.95),
    mayor: percentil(intervalos, 1),
    saltos: intervalos.filter((ms) => ms > SALTO).length,
  };
}

/** El resultado en una frase por idea, para quien no programa. */
export function explicar({ vistas, calor, primerDibujo }: Medicion): string[] {
  const peor = Math.max(...vistas.map(({ intervalos }) => medirRitmo(intervalos).p95));
  const fluidez =
    peor <= FLUIDO
      ? 'Se mueve fluido.'
      : peor <= ACEPTABLE
        ? 'Se mueve bien, sin sobrar.'
        : 'Se traba en algunos momentos.';
  return [
    fluidez,
    `La ciudad apareció en ${decimal(primerDibujo / 1000)} segundos.`,
    perdida(calor) > PERDIDA
      ? 'Al final iba más lento: parece que el equipo se calentó.'
      : 'Mantuvo el ritmo hasta el final.',
  ];
}

/** El texto que se copia: primero lo que se entiende, después los números. */
export function redactar(medicion: Medicion): string {
  const { vistas, calor, primerDibujo, bloqueo, navegador } = medicion;
  const lienzo = vistas[0]?.contadores;
  return [
    'Popatown: prueba de fluidez',
    ...explicar(medicion),
    '',
    ...vistas.flatMap(({ nombre, intervalos, trabajo, contadores }) => {
      const { porSegundo, mediana, p95, mayor, saltos } = medirRitmo(intervalos);
      return [
        `${nombre}: ${decimal(porSegundo)} cuadros por segundo`,
        `  tiempo por cuadro: ${decimal(mediana)} ms; p95: ${decimal(p95)} ms; mayor: ${decimal(mayor)} ms; saltos de más de ${SALTO} ms: ${saltos}`,
        `  procesador: ${decimal(percentil(trabajo, 0.5))} ms; p95: ${decimal(percentil(trabajo, 0.95))} ms`,
        `  ${contadores.llamadas} llamadas y ${decimal(contadores.triangulos)} triángulos`,
      ];
    }),
    `Calor: ${decimal(medirRitmo(calor.antes).porSegundo)} cuadros por segundo al comienzo y ${decimal(medirRitmo(calor.despues).porSegundo)} al final`,
    '',
    `Primer dibujo: ${Math.round(primerDibujo)} ms`,
    ...(lienzo
      ? [
          ...repartirCarga(medicion, lienzo.carga),
          `Generar la ciudad: ${Math.round(lienzo.carga.generar)} ms`,
          `Lienzo: ${lienzo.ancho} × ${lienzo.alto}, densidad ${decimal(lienzo.densidad)}`,
          `Programas de la tarjeta: ${lienzo.carga.alEntrar} para el primer cuadro, ${lienzo.carga.adelantados} pedidos mientras bajaba la ciudad, ${lienzo.programas} en total`,
          `Geometrías: ${lienzo.geometrias}; texturas: ${lienzo.texturas}`,
          `Peso de las mallas: ${decimal(lienzo.peso)} MB`,
        ]
      : []),
    `Bloqueo más largo: ${bloqueo === undefined ? 'el navegador no lo dice' : `${Math.round(bloqueo)} ms`}`,
    `Navegador: ${navegador}`,
  ].join('\n');
}

/** De qué está hecho el primer dibujo. Las partes suman el total: lo que no se sabe explicar también sale. */
function repartirCarga(
  { llegada, primerDibujo }: Medicion,
  { generar, pasos, pausas, programas, subir, completar, pintar }: Carga,
): string[] {
  const { pagina, bajado, evaluado, kilobytes } = llegada;
  const partes: readonly (readonly [string, number])[] = [
    ['recibir la página', pagina],
    [`bajar el código (${Math.round(kilobytes)} KB por la red)`, bajado - pagina],
    ['leer y correr el código', evaluado - bajado],
    ['generar la ciudad', generar],
    ['pausas para la página', pausas],
    ['esperar los programas de la tarjeta', programas],
    ['subir todo y pintar el primer cuadro', subir],
  ];
  const explicado = partes.reduce((suma, [, ms]) => suma + ms, 0);
  return [
    ...[...partes, ['sin explicar', primerDibujo - explicado] as const].map(
      ([nombre, ms]) => `  ${nombre}: ${Math.round(ms)} ms`,
    ),
    `  al generar: ${Object.entries(pasos)
      .map(([paso, ms]) => `${paso} ${Math.round(ms)}`)
      .join(', ')}`,
    `  con la ciudad ya a la vista: ${Math.round(completar)} ms en levantar lo que falta y ${Math.round(pintar)} ms en el segundo cuadro`,
  ];
}

function perdida({ antes, despues }: Medicion['calor']): number {
  const inicial = medirRitmo(antes).porSegundo;
  return inicial ? 1 - medirRitmo(despues).porSegundo / inicial : 0;
}

const decimal = (valor: number) => valor.toLocaleString('es-CO', { maximumFractionDigits: 1 });
