import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada, Gente, Personaje } from '../ciudad/contrato.ts';
import { revisarCiudad } from '../ciudad/revisar.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { type Caminante, dondeEsta, poblar } from './persona.ts';
import { type Ruta, trazarRutas } from './rutas.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const cuadrado = (x0: number, z0: number, x1: number, z1: number) => [
  en(x0, z0),
  en(x1, z0),
  en(x1, z1),
  en(x0, z1),
];
const personaje: Personaje = {
  altura: 1.7,
  colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] },
  peso: 1,
};
const gente: Gente = {
  personajes: { ana: personaje, luis: personaje },
  densidad: 5,
  alcance: 200,
  semilla: 3,
};
/** Un sendero de 80 m, de occidente a oriente, sin nada que estorbe. */
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  vista: { desde: en(0, 0), altura: 10, encuadre: ['casa'] },
  estilo: {
    pisosPorDefecto: 2,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  },
  edificios: [{ id: 'casa', contorno: cuadrado(-10, 60, 10, 80) }],
  vias: [{ id: 'sendero', trazado: [en(-40, 0), en(40, 0)], ancho: 3, superficie: 'piedra' }],
  gente,
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};
const trazar = (cambios: Partial<Ciudad> = {}) => {
  const otra = { ...ciudad, ...cambios };
  return trazarRutas(otra, repartirSuelo(otra, proyeccion), proyeccion);
};
/** Los pedazos de x que tapa alguna ruta. */
const tapa = (rutas: readonly Ruta[], x: number) =>
  rutas.some(
    ({ desde, hasta }) => Math.min(desde.x, hasta.x) <= x && Math.max(desde.x, hasta.x) >= x,
  );

describe('rutas', () => {
  test('rodean lo que estorba y siguen por el otro lado', () => {
    const poste = { piezas: [], solidos: [{ en: [0, 0] as const, radio: 0.3 }] };
    const rutas = trazar({
      modelos: { poste },
      objetos: [{ id: 'poste', modelo: 'poste', en: en(-20, 1) }],
    });
    const cerca = rutas.filter(
      ({ desde, hasta }) => Math.min(desde.x, hasta.x) < -20 && Math.max(desde.x, hasta.x) > -20,
    );
    expect(tapa(trazar(), -20)).toBe(true);
    expect(cerca.length).toBeGreaterThan(0);
    for (const { desde } of cerca) expect(desde.z).toBeLessThan(0);
  });

  test('van por los dos lados del sendero, sin salirse ni juntarse en las puntas', () => {
    const rutas = trazar();
    expect(rutas).toHaveLength(6);
    for (const { desde, hasta, largo, nivel } of rutas) {
      expect(Math.abs(desde.z)).toBeLessThanOrEqual(1.1 + 1e-6);
      expect(desde.z).toBeCloseTo(hasta.z);
      expect(largo).toBeCloseTo(80 / 3 - 1.64 * 2, 1);
      expect(nivel).toBe(0);
    }
    expect(new Set(rutas.map(({ desde }) => Math.sign(desde.z)))).toEqual(new Set([-1, 1]));
  });

  test('se cortan antes de un muro', () => {
    const casa = { id: 'casa', contorno: cuadrado(0, -5, 10, 5) };
    const rutas = trazar({ edificios: [casa] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [-0.3, 0, 5, 10, 10.3]) expect(tapa(rutas, x)).toBe(false);
  });

  test('se corren hacia el centro si algo tapa solo el borde', () => {
    const poste = { id: 'casa', contorno: cuadrado(-40, 1, 40, 5) };
    expect(trazar({ edificios: [poste] })).toHaveLength(6);
  });

  test('no pisan la calzada ni el paso de los carros', () => {
    const calle = { id: 'calle', trazado: [en(5, -40), en(5, 40)], ancho: 6 };
    const rutas = trazar({ vias: [...ciudad.vias, calle] });
    expect(rutas.length).toBeGreaterThan(0);
    for (const x of [1.7, 5, 8.3]) expect(tapa(rutas, x)).toBe(false);
    // Aunque una plaza tape la calzada, por ahí siguen pasando carros.
    const plaza = {
      id: 'plaza',
      superficie: 'piedra',
      contorno: cuadrado(-60, -60, 60, 50),
    } as const;
    const enPlaza = trazar({ vias: [...ciudad.vias, calle], suelos: [plaza] });
    expect(enPlaza.length).toBeGreaterThan(0);
    for (const x of [3.5, 5, 6.5]) expect(tapa(enPlaza, x)).toBe(false);
  });

  test('se cortan donde el piso cambia de nivel, y cada una sabe el suyo', () => {
    const grada = {
      id: 'grada',
      superficie: 'piedra',
      nivel: 0.3,
      contorno: cuadrado(0, -5, 60, 5),
    } as const;
    const rutas = trazar({ suelos: [grada] });
    expect(new Set(rutas.map(({ nivel }) => nivel))).toEqual(new Set([0, 0.3]));
    expect(tapa(rutas, 0)).toBe(false);
    for (const { desde, hasta, nivel } of rutas) {
      expect(Math.min(desde.x, hasta.x) > 0).toBe(nivel === 0.3);
    }
  });

  test('no pasan del alcance, y sin gente no hay', () => {
    const rutas = trazar({ gente: { ...gente, alcance: 20 } });
    expect(rutas.length).toBeGreaterThan(0);
    for (const { desde, hasta } of rutas) {
      for (const { x, z } of [desde, hasta]) expect(Math.hypot(x, z)).toBeLessThanOrEqual(20);
    }
    const { gente: _, ...vacia } = ciudad;
    const suelo = repartirSuelo(vacia, proyeccion);
    expect(trazarRutas(vacia, suelo, proyeccion)).toEqual([]);
    expect(poblar(vacia, trazar(), 1)).toEqual([]);
    expect(revisarCiudad(vacia)).toEqual([]);
  });
});

describe('poblar', () => {
  const rutas = trazar();
  const personas = poblar(ciudad, rutas, 3);

  test('la misma semilla da la misma gente y otra semilla da otra', () => {
    expect(personas.length).toBeGreaterThan(3);
    expect(poblar(ciudad, rutas, 3)).toEqual(personas);
    expect(poblar(ciudad, rutas, 4)).not.toEqual(personas);
    expect(new Set(personas.map(({ id }) => id)).size).toBe(personas.length);
  });

  test('en promedio respeta la densidad', () => {
    const largo = rutas.reduce((suma, ruta) => suma + ruta.largo, 0);
    const semillas = Array.from({ length: 300 }, (_, i) => poblar(ciudad, rutas, i).length);
    const promedio = semillas.reduce((a, b) => a + b, 0) / semillas.length;
    expect(promedio / ((largo * gente.densidad) / 100)).toBeCloseTo(1, 1);
  });

  test('agregar un personaje no mueve a nadie, y solo cambia a quienes les toca', () => {
    const conEva = {
      ...ciudad,
      gente: { ...gente, personajes: { eva: personaje, ...gente.personajes } },
    };
    const despues = poblar(conEva, rutas, 3);
    expect(despues.map(({ personaje: _, ...resto }) => resto)).toEqual(
      personas.map(({ personaje: _, ...resto }) => resto),
    );
    for (const [i, { personaje: quien }] of despues.entries()) {
      if (quien !== 'eva') expect(quien).toBe(personas[i]?.personaje);
    }
  });

  test('una ruta nueva no cambia a la gente de las demás', () => {
    expect(poblar(ciudad, rutas.slice(2), 3)).toEqual(
      personas.filter(({ recorrido }) => rutas.indexOf(recorrido) >= 2),
    );
  });

  test('el peso decide qué tan seguido sale cada personaje', () => {
    const pesos = { ana: { ...personaje, peso: 3 }, luis: personaje };
    const otra = { ...ciudad, gente: { ...gente, personajes: pesos } };
    const todas = Array.from({ length: 400 }, (_, i) => poblar(otra, rutas, i)).flat();
    const anas = todas.filter(({ personaje: quien }) => quien === 'ana').length;
    expect(anas / todas.length).toBeCloseTo(0.75, 1);
  });
});

describe('dondeEsta', () => {
  const persona: Caminante = {
    id: 'ana',
    personaje: 'ana',
    recorrido: {
      tipo: 'ruta',
      desde: { x: 0, z: 0 },
      hasta: { x: 12, z: 0 },
      largo: 12,
      nivel: -0.15,
    },
    velocidad: 1.2,
    fase: 0,
  };
  const PASO = 1 / 60;

  test('no depende de lo que se preguntó antes', () => {
    const directo = dondeEsta(persona, 500);
    for (let t = 0; t < 500; t++) dondeEsta(persona, t);
    expect(dondeEsta(persona, 500)).toEqual(directo);
  });

  test('sale mirando al oriente, frena en la punta y vuelve mirando al occidente', () => {
    const ida = dondeEsta(persona, 5);
    expect(ida).toMatchObject({ y: -0.15, ritmo: 1 });
    expect(ida.x).toBeCloseTo(6);
    expect(Math.sin(ida.rumbo)).toBeCloseTo(1);
    const punta = dondeEsta(persona, 10);
    expect(punta.ritmo).toBeCloseTo(0);
    expect(punta.x).toBeGreaterThan(11.4);
    const regreso = dondeEsta(persona, 15);
    expect(regreso.x).toBeCloseTo(6);
    expect(Math.sin(regreso.rumbo)).toBeCloseTo(-1);
  });

  test('durante dos vueltas no salta, no corre y el ritmo es su velocidad real', () => {
    let antes = dondeEsta(persona, 0);
    for (let i = 1; i < 40 / PASO; i++) {
      const ahora = dondeEsta(persona, i * PASO);
      const rapidez = Math.hypot(ahora.x - antes.x, ahora.z - antes.z) / PASO;
      expect(rapidez).toBeLessThan(1.6);
      expect(Math.abs(rapidez - ahora.ritmo * persona.velocidad)).toBeLessThan(0.06);
      const giro = ahora.rumbo - antes.rumbo;
      expect(Math.abs(Math.atan2(Math.sin(giro), Math.cos(giro)))).toBeLessThan(0.15);
      antes = ahora;
    }
  });
});

test('la revisión avisa si la gente trae datos malos', () => {
  const colores = { ...personaje.colores, piel: [] };
  const mala = {
    personajes: { ana: { altura: 0, peso: -1, colores } },
    densidad: 0,
    alcance: 75,
    semilla: 1,
  };
  expect(revisarCiudad({ ...ciudad, gente: mala })).toEqual([
    'gente: densidad debe ser mayor que cero.',
    'ana: altura debe ser mayor que cero.',
    'ana: el peso no puede ser negativo.',
    'ana: no tiene colores de piel.',
  ]);
  expect(revisarCiudad({ ...ciudad, gente: { ...gente, personajes: {} } })).toEqual([
    'gente: no hay personajes.',
  ]);
});
