import {
  buscarOrillas,
  type Caminante,
  crearAndenes,
  crearCercanos,
  crearProyeccion,
  crearRelieve,
  dondeEsta,
  gestoDe,
  giroCorto,
  type Lugar,
  metrosEntre,
  type Ocupante,
  ocupar,
  type Punto,
  poblar,
  quedarse,
  repartirSuelo,
  rodea,
  rumboA,
  sacarAmbulantes,
  solidosDe,
  terminar,
  trazarRutas,
  vestir,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const suelo = repartirSuelo(popayan, proyeccion);
const rutas = trazarRutas(popayan, suelo, proyeccion);
const andenes = terminar(buscarOrillas(popayan, suelo, proyeccion)).flatMap((tramo) =>
  terminar(tramo.trazar()),
);
const porDondeSeVa = andenes.flatMap(({ linea }) => linea?.puntos ?? []);
const TODO = { lista: Number.POSITIVE_INFINITY, alistar: Number.POSITIVE_INFINITY };
const poblarTodo = (semilla: number) => {
  const enElParque = poblar(popayan, rutas, semilla);
  const todos = crearAndenes(popayan, suelo, proyeccion, semilla, TODO, rutas);
  const centro = { x: 0, z: 0 };
  return {
    enElParque,
    enAndenes: [
      ...todos.llenar(centro),
      ...[...todos.completar(centro)].flatMap((llegan) => llegan ?? []),
    ],
  };
};
/** Medio cuerpo, en metros. */
const CUERPO = 0.15;
const CADA = 0.5;
const DIEZ_MINUTOS = 600;
/** Metros del tobillo a la punta. */
const LARGO_PIE = 0.18;
const CUERPO_MEDIO = { altura: 1.68, ancho: 1, soltura: 1, braceo: 1 };

interface Contorno {
  /** Los bordes que pasan por cada metro de norte a sur. */
  readonly bordes: ReadonlyMap<number, readonly (readonly [Punto, Punto])[]>;
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

/** Con su caja, para descartar rápido lo que está lejos. */
const medir = (puntos: readonly Punto[]): Contorno => {
  const xs = puntos.map(({ x }) => x);
  const zs = puntos.map(({ z }) => z);
  const bordes = new Map<number, (readonly [Punto, Punto])[]>();
  for (const [i, a] of puntos.entries()) {
    const b = puntos[(i + 1) % puntos.length] ?? a;
    for (let k = Math.floor(Math.min(a.z, b.z)); k <= Math.floor(Math.max(a.z, b.z)); k++) {
      const suyos = bordes.get(k);
      if (suyos) suyos.push([a, b]);
      else bordes.set(k, [[a, b]]);
    }
  }
  return {
    bordes,
    x: [Math.min(...xs), Math.max(...xs)],
    z: [Math.min(...zs), Math.max(...zs)],
  };
};
const calzada = suelo
  .filter(({ superficie }) => superficie === 'calzada')
  .flatMap(({ anillos }) => anillos.map(medir));
const casas = popayan.edificios.map(({ contorno }) => medir(contorno.map(proyeccion.aMetros)));
/** Por cuadros de 20 m, los que tocan con su caja el cuadro donde queda el punto: los demás no pueden tenerlo. */
function porCuadros<Algo extends Pick<Contorno, 'x' | 'z'>>(unos: readonly Algo[]) {
  const cuadros = new Map<string, Algo[]>();
  for (const uno of unos) {
    for (let i = Math.floor(uno.x[0] / 20); i <= Math.floor(uno.x[1] / 20); i++) {
      for (let j = Math.floor(uno.z[0] / 20); j <= Math.floor(uno.z[1] / 20); j++) {
        const cuadro = cuadros.get(`${i},${j}`);
        if (cuadro) cuadro.push(uno);
        else cuadros.set(`${i},${j}`, [uno]);
      }
    }
  }
  return ({ x, z }: Punto): readonly Algo[] =>
    cuadros.get(`${Math.floor(x / 20)},${Math.floor(z / 20)}`) ?? [];
}
const casasEn = porCuadros(casas);
const calzadaEn = porCuadros(calzada);
// Parte por parte: en el borde de dos partes caben décimas de milímetro que cuentan dos veces.
const anillosEn = porCuadros(
  suelo.flatMap(({ nivel, anillos }, parte) =>
    anillos.map((anillo) => ({ ...medir(anillo), nivel, parte })),
  ),
);

/** Escrito aparte del core, para no revisar la cuenta con la misma cuenta. */
function adentro({ x, z }: Punto, contornos: readonly Contorno[]): boolean {
  let cruces = 0;
  for (const { bordes, x: enX, z: enZ } of contornos) {
    if (x < enX[0] || x > enX[1] || z < enZ[0] || z > enZ[1]) continue;
    for (const [a, b] of bordes.get(Math.floor(z)) ?? []) {
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) cruces++;
    }
  }
  return cruces % 2 === 1;
}

/** El de la primera parte del suelo que lo tenga. */
function pisoEn(punto: Punto): number | undefined {
  const cerca = anillosEn(punto);
  return cerca.find(({ parte }) =>
    adentro(
      punto,
      cerca.filter((otro) => otro.parte === parte),
    ),
  )?.nivel;
}

/** Por cuadros de `lado` metros. Responde quiénes pueden estar a menos de esa distancia de un punto. */
function repartir<Algo extends Punto>(unos: readonly Algo[], lado: number) {
  const cuadros = new Map<string, Algo[]>();
  const clave = (i: number, j: number) => `${i},${j}`;
  for (const uno of unos) {
    const suya = clave(Math.floor(uno.x / lado), Math.floor(uno.z / lado));
    const cuadro = cuadros.get(suya);
    if (cuadro) cuadro.push(uno);
    else cuadros.set(suya, [uno]);
  }
  return ({ x, z }: Punto): Algo[] => {
    const [i, j] = [Math.floor(x / lado), Math.floor(z / lado)];
    return [-1, 0, 1].flatMap((a) =>
      [-1, 0, 1].flatMap((b) => cuadros.get(clave(i + a, j + b)) ?? []),
    );
  };
}

const limite = (popayan.paseo?.limite ?? []).map(proyeccion.aMetros);
/** Puntos cada 20 m por todo el terreno que se puede recorrer. */
const dondeSeCamina = Array.from({ length: 90 * 55 }, (_, i) => ({
  x: -820 + (i % 90) * 20,
  z: -620 + Math.floor(i / 90) * 20,
})).filter((punto) => rodea(limite, punto));

const alrededor = ({ x, z }: Punto): Punto[] => [
  { x, z },
  { x: x + CUERPO, z },
  { x: x - CUERPO, z },
  { x, z: z + CUERPO },
  { x, z: z - CUERPO },
];

test('hay rutas y gente en el parque', () => {
  expect(rutas.reduce((suma, { largo }) => suma + largo, 0)).toBeGreaterThan(1000);
  expect(poblar(popayan, rutas, 1).length).toBeGreaterThan(10);
});

describe('con la semilla de la ciudad', () => {
  const { gente } = popayan;
  if (!gente) throw new Error('Popayán no tiene gente');
  const { enElParque, enAndenes } = poblarTodo(gente.semilla);
  const caminantes = [...enElParque, ...enAndenes];
  const quietos = ocupar(popayan, suelo, proyeccion, gente.semilla);

  test('el parque está lleno, sin pasarse de lo medido en celular', () => {
    // Desde 140 caminantes el core empieza a dejar gente por fuera en un celular.
    expect(enElParque.length).toBeGreaterThan(110);
    expect(enElParque.length).toBeLessThanOrEqual(140);
    const enSuSitio = quietos.filter(({ recorrido: { x, z } }) => Math.hypot(x, z) < gente.alcance);
    expect(enSuSitio.length).toBeGreaterThan(110);
    expect(enSuSitio.length).toBeLessThan(140);
  });

  test('los andenes tienen menos gente que el parque', () => {
    const instantes = [0, 60, 120, 180, 240];
    const aLaRedonda = (personas: readonly Caminante[]) => {
      const lugares = repartir(
        instantes.flatMap((t) => personas.map((persona) => dondeEsta(persona, t))),
        40,
      );
      return (centro: Punto) =>
        lugares(centro).filter((lugar) => Math.hypot(lugar.x - centro.x, lugar.z - centro.z) < 40)
          .length;
    };
    const elParque = aLaRedonda(enElParque)({ x: 0, z: 0 });
    const enLaCalle = aLaRedonda(enAndenes);
    for (const punto of dondeSeCamina) expect(enLaCalle(punto)).toBeLessThan(elParque);
  });

  test('en cualquier calle se ve gente cerca', () => {
    const instantes = [0, 47, 94].map((t) =>
      repartir(
        caminantes.map((persona) => dondeEsta(persona, t)),
        50,
      ),
    );
    const cuantos = popayan.vias.flatMap(({ trazado }) => {
      const puntos = trazado.map(proyeccion.aMetros);
      return puntos.slice(1).flatMap((b, i) => {
        const a = puntos[i] ?? b;
        const pasos = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 10);
        return Array.from({ length: pasos }, (_, k) => {
          const parte = (k + 0.5) / pasos;
          return { x: a.x + (b.x - a.x) * parte, z: a.z + (b.z - a.z) * parte };
        })
          .filter((punto) => rodea(limite, punto))
          .map((aqui) =>
            Math.min(
              ...instantes.map(
                (lugares) =>
                  lugares(aqui).filter(({ x, z }) => Math.hypot(x - aqui.x, z - aqui.z) < 50)
                    .length,
              ),
            ),
          );
      });
    });
    expect(cuantos.length).toBeGreaterThan(500);
    // Lo que falta son pedazos donde las casas del mapa no dejan andén por donde caminar.
    expect(cuantos.filter((n) => n < 2).length / cuantos.length).toBeLessThan(0.03);
  });

  test('en las calles 4 y 5 se camina por los cuatro andenes de cada cuadra', () => {
    const cuadras = [
      'via-673991259',
      'via-1597080368',
      'via-172705872',
      'via-673991256',
      'via-566815061',
      'via-673991252',
      'via-1598003913',
      'via-673991255',
      'via-1598012300',
      'via-350309002',
    ];
    for (const clave of cuadras) {
      const via = popayan.vias.find(({ id }) => id === clave);
      const puntos = (via?.trazado ?? []).map(proyeccion.aMetros);
      expect(puntos.length, clave).toBeGreaterThan(1);
      for (const [i, a] of puntos.slice(0, -1).entries()) {
        const b = puntos[i + 1] ?? a;
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const largo = Math.hypot(dx, dz);
        // La boca, entre la cuadra y la esquina: ahí nadie da vueltas.
        if (largo < 6) continue;
        const lados = porDondeSeVa.flatMap((punto) => {
          const [x, z] = [punto.x - a.x, punto.z - a.z];
          const avance = (x * dx + z * dz) / largo;
          const lado = (z * dx - x * dz) / largo;
          return avance > 0 && avance < largo && Math.abs(lado) < 8 ? [Math.sign(lado)] : [];
        });
        expect(new Set(lados), `${clave}, tramo ${i}`).toEqual(new Set([-1, 1]));
      }
    }
  });

  test('en ningún sitio hay más gente de los andenes cerca que la que cabe en el cupo', () => {
    // Los de `escena/gente.ts`. Con más, a lo lejos la gente se cortaría en seco.
    const cercanos = crearCercanos(200, Number.POSITIVE_INFINITY);
    cercanos.agregar(enAndenes);
    const mayor = Math.max(...dondeSeCamina.map((punto) => cercanos.buscar(punto).length));
    expect(mayor).toBeLessThanOrEqual(280);
  });

  test('hay un puesto de cada oficio, y además gente sentada', () => {
    const { puestos = [] } = gente;
    expect(quietos.slice(0, puestos.length).map(({ id }) => id)).toEqual(
      puestos.map(({ id }) => id),
    );
    const sentados = quietos.slice(puestos.length);
    expect(sentados.length).toBeGreaterThanOrEqual(4);
    expect(sentados.some(({ charla }) => charla)).toBe(true);
    // Los oficios solo salen en su puesto.
    const oficios = ['raspadero', 'lustrabotas', 'vendedora-de-maiz', 'vendedor', 'vendedora'];
    const sueltos = [...caminantes, ...sentados].map(({ personaje }) => personaje);
    expect(sueltos.filter((personaje) => oficios.includes(personaje))).toEqual([]);
  });

  test('por la tarde ensayan dos grupos en la plazoleta, y dejan por dónde pasar', () => {
    const { bailes = [] } = gente;
    const bailan = quietos.filter(({ baile }) => baile);
    expect(bailan.length).toBe(bailes.flatMap(({ bailarines }) => bailarines).length);
    for (const { id, negocio, recorrido } of bailan) {
      expect(popayan.negocios?.[negocio ?? ''], id).toBeDefined();
      expect(recorrido.nivel, id).toBe(0);
      // Lo que se mueve alguien al bailar, con los brazos abiertos.
      for (let i = 0; i < 12; i++) {
        const angulo = (i / 12) * Math.PI * 2;
        const punto = {
          x: recorrido.x + Math.cos(angulo) * 1.1,
          z: recorrido.z + Math.sin(angulo) * 1.1,
        };
        expect(pisoEn(punto), id).toBe(0);
        expect(
          casas.some((casa) => adentro(punto, [casa])),
          id,
        ).toBe(false);
      }
    }
  });

  test('nadie flota ni queda en la calzada, en un edificio o encima de otro', () => {
    const pisos = new Map(quietos.map(({ id, recorrido }) => [id, recorrido.nivel]));
    for (const quien of quietos) {
      const { id, recorrido } = quien;
      const { muslos, pies } = quedarse(quien, CUERPO_MEDIO, gestoDe(quien, 0));
      // Con el pie en un apoyo el piso queda más abajo: lo que importa es que haya piso ahí.
      const puntas = pies.map(({ origen: [x, , z], frente }) => ({
        x: x + frente[0] * LARGO_PIE,
        z: z + frente[2] * LARGO_PIE,
      }));
      const partes = [...muslos, ...pies].map(({ origen: [x, , z] }) => ({ x, z }));
      // Sentado en el borde de un jardín, el piso que cuenta es el de los pies.
      const enElBorde = id.startsWith('borde-');
      if (enElBorde) expect(pisoEn(recorrido), id).toBe(recorrido.asiento);
      const apoyos = enElBorde ? puntas : [...partes, ...puntas];
      for (const punto of apoyos) expect(pisoEn(punto), id).toBe(recorrido.nivel);
      for (const punto of [...partes, ...puntas]) {
        expect(adentro(punto, calzada), id).toBe(false);
        expect(
          casas.some((casa) => adentro(punto, [casa])),
          id,
        ).toBe(false);
      }
      for (const otro of quietos) {
        if (otro === quien) continue;
        const { x, z } = otro.recorrido;
        expect(Math.hypot(x - recorrido.x, z - recorrido.z), id).toBeGreaterThan(0.5);
      }
    }
    expect(pisos.get('vende-raspados-1')).toBe(0);
    expect(pisos.get('lustra')).toBe(0);
    expect(pisos.get('vende-maiz')).toBe(0);
  });

  test('en diez minutos nadie que camina toca a quien está en su sitio', () => {
    // El cuerpo de cada quien se calcula una vez: preguntarlo por cada pareja tarda segundos.
    const cuerpos = quietos.map((quien) => {
      const { muslos, pies } = quedarse(quien, CUERPO_MEDIO, gestoDe(quien, 0));
      return {
        id: quien.id,
        centro: quien.recorrido,
        puntos: [...muslos, ...pies].map(({ origen: [x, , z] }) => ({ x, z })),
      };
    });
    const tocan = new Set<string>();
    for (const persona of caminantes) {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const { x, z } = dondeEsta(persona, t);
        for (const { id, centro, puntos } of cuerpos) {
          // Ningún cuerpo llega a dos metros de su sitio.
          if (Math.abs(centro.x - x) > 2 || Math.abs(centro.z - z) > 2) continue;
          const cerca = puntos.some((punto) => Math.hypot(punto.x - x, punto.z - z) < 0.35);
          if (cerca) tocan.add(`${persona.id} y ${id}`);
        }
      }
    }
    expect([...tocan]).toEqual([]);
  });

  test('en diez minutos ningún carrito toca a nadie, ni un objeto, ni se sale del andén', () => {
    const ambulantes = sacarAmbulantes(popayan, suelo, proyeccion);
    expect(ambulantes.length).toBeGreaterThan(0);
    const fijos = [
      ...solidosDe(popayan, proyeccion).map(({ de, centro, radio }) => ({
        id: de,
        ...centro,
        radio,
      })),
      ...quietos.map(({ id, recorrido: { x, z } }) => ({ id, x, z, radio: 0.3 })),
    ];
    const tocan = new Set<string>();
    for (const quien of ambulantes) {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const { x, z, y, rumbo } = dondeEsta(quien, t);
        // Quien empuja y dos círculos que cubren su carrito.
        const bultos = [0, 0.7, 1.05].map((metros) => ({
          x: x + Math.sin(rumbo) * metros,
          z: z - Math.cos(rumbo) * metros,
        }));
        const caminan = caminantes.map((persona) => ({
          id: persona.id,
          ...dondeEsta(persona, t),
          radio: 0.25,
        }));
        for (const bulto of bultos) {
          if (pisoEn(bulto) !== y) tocan.add(`el piso en ${bulto.x}, ${bulto.z}`);
          for (const otro of [...fijos, ...caminan]) {
            const aire = Math.hypot(otro.x - bulto.x, otro.z - bulto.z) - otro.radio;
            if (aire < 0.4) tocan.add(otro.id);
          }
        }
      }
    }
    expect([...tocan]).toEqual([]);
  });

  test('en diez minutos no se ven dos iguales a menos de 6 metros', () => {
    const personas = [...caminantes, ...sacarAmbulantes(popayan, suelo, proyeccion), ...quietos];
    const aspectos = vestir(gente, personas);
    const iguales = personas.flatMap((una, i) =>
      personas.slice(i + 1).flatMap((otra, j) => {
        const [a, b] = [aspectos[i], aspectos[i + 1 + j]];
        return a?.arriba === b?.arriba && a?.abajo === b?.abajo ? [[una, otra] as const] : [];
      }),
    );
    const lugarDe = (quien: Caminante | Ocupante, t: number): Punto =>
      'velocidad' in quien ? dondeEsta(quien, t) : quien.recorrido;
    const juntas = iguales.filter(([una, otra]) => {
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const [a, b] = [lugarDe(una, t), lugarDe(otra, t)];
        if (Math.hypot(a.x - b.x, a.z - b.z) < 6) return true;
      }
      return false;
    });
    expect(juntas).toEqual([]);
  });
});

test('la revisión sí reconoce una calzada y una casa', () => {
  // Calle 4 entre carreras 7 y 8, y el centro de la Torre del Reloj.
  const calle = proyeccion.aMetros([-76.60702, 2.44261]);
  const torre = popayan.edificios.find(({ id }) => id === 'edificio-197016016');
  const puntos = (torre?.contorno ?? []).map(proyeccion.aMetros);
  const centro = {
    x: puntos.reduce((suma, { x }) => suma + x, 0) / puntos.length,
    z: puntos.reduce((suma, { z }) => suma + z, 0) / puntos.length,
  };
  expect(adentro(calle, calzada)).toBe(true);
  expect(casas.some((casa) => adentro(centro, [casa]))).toBe(true);
});

describe.each([1, 2, 3])('con la semilla %d, durante diez minutos', (semilla) => {
  const { enElParque, enAndenes } = poblarTodo(semilla);
  const personas = [...enElParque, ...enAndenes];
  const porElPuente = personas.filter(({ recorrido }) => recorrido.enPuente);
  const porElSuelo = personas.filter(({ recorrido }) => !recorrido.enPuente);
  // Cada quien repite su camino muchas veces: basta revisar una vez cada 10 cm.
  const lugaresDe = (unos: readonly Caminante[]) =>
    unos.flatMap((persona) => {
      const vistos = new Map<string, Lugar>();
      for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
        const lugar = dondeEsta(persona, t);
        vistos.set(`${lugar.x.toFixed(1)},${lugar.z.toFixed(1)}`, lugar);
      }
      return [...vistos.values()];
    });
  const lugares = lugaresDe(porElSuelo);

  test('mirando el parque cinco minutos desde la entrada, casi nadie se devuelve', () => {
    const { paseo } = popayan;
    if (!paseo) throw new Error('Falta por dónde se entra');
    const entrada = proyeccion.aMetros(paseo.desde);
    const frente = (paseo.giro * Math.PI) / 180;
    const seVe = (lugar: Lugar) =>
      metrosEntre(entrada, lugar) < 120 &&
      Math.abs(giroCorto(rumboA(entrada, lugar) - frente)) < 0.9;
    let vistos = 0;
    const seDevuelven: string[] = [];
    for (const persona of personas) {
      const lugares = Array.from({ length: 600 }, (_, i) => dondeEsta(persona, i * CADA));
      if (!lugares.some(seVe)) continue;
      vistos++;
      // Más de 140 grados en cuatro segundos: una esquina no alcanza.
      const voltea = lugares.some((lugar, i) => {
        const antes = lugares[i - 8];
        return antes && seVe(lugar) && Math.abs(giroCorto(lugar.rumbo - antes.rumbo)) > 2.44;
      });
      if (voltea) seDevuelven.push(persona.id);
    }
    expect(vistos).toBeGreaterThan(90);
    expect(seDevuelven.length / vistos).toBeLessThanOrEqual(0.1);
    for (const { recorrido } of personas) {
      // Por los puentes se va y se vuelve: no hay para dónde seguir.
      if (!recorrido.enPuente) expect(recorrido.largo).toBeGreaterThanOrEqual(40);
    }
    expect(enElParque.length).toBeGreaterThan(100);
  });

  test.each([
    ['por el suelo', porElSuelo],
    ['por los puentes', porElPuente],
  ])('nadie que camina %s queda a menos de 80 cm de otro', (_, unos) => {
    let cerca = Number.POSITIVE_INFINITY;
    for (let t = 0; t < DIEZ_MINUTOS; t += CADA) {
      // De occidente a oriente: a cada quien solo se le comparan los que siguen, hasta un metro más allá.
      const ahora = unos.map((persona) => dondeEsta(persona, t)).sort((a, b) => a.x - b.x);
      for (const [i, a] of ahora.entries()) {
        for (let j = i + 1; j < ahora.length; j++) {
          const b = ahora[j] ?? a;
          if (b.x - a.x > 1) break;
          cerca = Math.min(cerca, Math.hypot(a.x - b.x, a.z - b.z));
        }
      }
    }
    expect(cerca).toBeGreaterThan(0.8 - 1e-6);
  });

  test('por el Puente del Humilladero siempre cruza alguien, y nadie se sale de su piso', () => {
    const { puentes } = crearRelieve(popayan, proyeccion);
    const enElLargo = porElPuente.filter(({ recorrido }) => recorrido.largo > 20);
    expect(enElLargo.length).toBeGreaterThan(4);
    const malos = lugaresDe(porElPuente).filter((lugar) =>
      alrededor(lugar).some((p) => puentes.every((puente) => puente.alturaEn(p) === undefined)),
    );
    expect(malos).toEqual([]);
  });

  test('nadie pisa la calzada', () => {
    const malos = lugares.filter((lugar) => alrededor(lugar).some((p) => adentro(p, calzadaEn(p))));
    expect(malos).toEqual([]);
  });

  test('nadie entra a un edificio', () => {
    const malos = lugares.filter((lugar) =>
      alrededor(lugar).some((p) => casasEn(p).some((casa) => adentro(p, [casa]))),
    );
    expect(malos).toEqual([]);
  });

  test('los pies van a la altura del piso', () => {
    const malos = lugares.filter((lugar) => pisoEn(lugar) !== lugar.y);
    expect(malos).toEqual([]);
  });

  test('nadie pasa de 1,6 metros por segundo', () => {
    for (const { velocidad } of personas) expect(velocidad).toBeLessThan(1.6);
  });
});
