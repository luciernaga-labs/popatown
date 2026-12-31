import { crearProyeccion, crearTerreno, type Puesto, type Punto, ponerEn } from '@popatown/core';
import { ORIGEN } from './origen.ts';
import { asientoDeLaGraderia } from './suelo/humilladero.ts';
import { PISOS } from './suelo/parque-caldas.ts';
import { terreno } from './terreno.ts';

/**
 * Quienes descansan fuera de las bancas: sentados en el borde de los jardines o de pie, conversando.
 * En las fotos del 29 de diciembre de 2026 hay gente así por todo el parque; los sitios son estimados.
 */
const proyeccion = crearProyeccion(ORIGEN);
const { aCoordenada } = proyeccion;
const { terrenoEn } = crearTerreno(terreno, proyeccion);
/** Metros entre dos que se sientan juntos. */
const HOMBRO_A_HOMBRO = 0.68;

interface Borde extends Punto {
  readonly id: string;
  /** Hacia el sendero, en grados. */
  readonly giro: number;
  /** De izquierda a derecha de quien los mira de frente. */
  readonly quienes: readonly string[];
}

const enElBorde = ({ id, giro, quienes, ...pie }: Borde): Puesto[] =>
  quienes.map((personaje, i) => ({
    id: `borde-${id}-${i + 1}`,
    personaje,
    en: aCoordenada(ponerEn(pie, giro, [(i - (quienes.length - 1) / 2) * HOMBRO_A_HOMBRO, 0])),
    giro,
    asiento: PISOS.bordillo.nivel,
    grupo: `borde-${id}`,
  }));

interface Corro extends Punto {
  readonly id: string;
  /** Hacia dónde queda el primero, en grados. */
  readonly giro: number;
  readonly quienes: readonly string[];
}

/** De pie, en círculo y mirando al centro. */
const enCorro = ({ id, x, z, giro, quienes }: Corro): Puesto[] => {
  const radio = quienes.length > 2 ? 0.62 : 0.48;
  return quienes.map((personaje, i) => {
    const hacia = giro + (i * 360) / quienes.length;
    return {
      id: `corro-${id}-${i + 1}`,
      personaje,
      en: aCoordenada(ponerEn({ x, z }, hacia, [0, radio])),
      giro: (hacia + 180) % 360,
      grupo: `corro-${id}`,
    };
  });
};

/** En la gradería del Humilladero, mirando al puente. En las fotos la gente se sienta suelta, de a uno o de a dos. */
const enLaGraderia = (muro: number, z: number, quienes: readonly string[]): Puesto[] => {
  const { x, altura } = asientoDeLaGraderia(muro);
  return quienes.map((personaje, i) => {
    const en = { x, z: z + i * HOMBRO_A_HOMBRO };
    return {
      id: `graderia-${muro}-${i + 1}`,
      personaje,
      en: aCoordenada(en),
      giro: 90,
      // Se cuenta desde el terreno, que aquí queda debajo de la gradería.
      asiento: altura - terrenoEn(en) + 0.04,
      grupo: `graderia-${muro}`,
    };
  });
};

export const descansan: readonly Puesto[] = [
  ...enLaGraderia(1, -260.4, ['mujer-jean', 'mujer-falda']),
  ...enLaGraderia(3, -246.2, ['hombre-jean', 'estudiante']),
  ...enLaGraderia(5, -254.8, ['estudiante']),
  ...[
    { id: 'plazoleta-sur', x: 0.33, z: 17.82, giro: 181.4, quienes: ['estudiante', 'mujer-jean'] },
    { id: 'plazoleta-oriente', x: 19.83, z: -1.02, giro: 91.4, quienes: ['hombre-jean'] },
    { id: 'plazoleta-occidente', x: -19.88, z: 1.75, giro: 257.6, quienes: ['mayor', 'mayor'] },
    { id: 'plazoleta-norte', x: 2.84, z: -22.4, giro: 8.4, quienes: ['mujer-falda', 'nina'] },
    { id: 'norte-1', x: -1, z: -41, giro: 18.4, quienes: ['hombre-jean', 'mujer-jean'] },
    { id: 'norte-2', x: 27.5, z: -31.51, giro: 18.4, quienes: ['estudiante', 'estudiante'] },
    { id: 'oriente-1', x: 43.2, z: -8, giro: 110.2, quienes: ['mujer-jean', 'mujer-falda'] },
    {
      id: 'oriente-2',
      x: 32.25,
      z: 22.06,
      giro: 110.2,
      quienes: ['hombre-jean', 'estudiante', 'mujer-jean'],
    },
    { id: 'sur-1', x: -4.75, z: 38.69, giro: 199, quienes: ['mujer-jean', 'nino', 'hombre-jean'] },
    { id: 'sur-2', x: 4.21, z: 41.78, giro: 199, quienes: ['mayor'] },
    { id: 'sur-3', x: -30.73, z: 29.72, giro: 199.1, quienes: ['estudiante', 'hombre-jean'] },
    { id: 'occidente-1', x: -46.3, z: 9.27, giro: 291.4, quienes: ['mujer-jean', 'nino', 'mayor'] },
    { id: 'occidente-2', x: -43.92, z: 3.23, giro: 291.4, quienes: ['hombre-jean'] },
  ].flatMap(enElBorde),
  ...[
    { id: 'norte', x: 26, z: -40, giro: 40, quienes: ['mujer-jean', 'hombre-jean', 'mujer-falda'] },
    { id: 'oriente', x: 42, z: 10, giro: 100, quienes: ['hombre-jean', 'mayor'] },
    { id: 'sur', x: -16, z: 42, giro: 75, quienes: ['estudiante', 'estudiante', 'mujer-jean'] },
    { id: 'occidente', x: -46, z: -12, giro: 10, quienes: ['mayor', 'mujer-falda', 'nina'] },
    {
      id: 'humilladero',
      x: 128,
      z: -244.9,
      giro: 60,
      quienes: ['mujer-jean', 'hombre-jean', 'mayor'],
    },
    { id: 'plazoleta', x: -3.5, z: -9.5, giro: 150, quienes: ['hombre-jean', 'mujer-jean'] },
  ].flatMap(enCorro),
];
