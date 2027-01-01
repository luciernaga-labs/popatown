import {
  avanzar,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Estorbos,
  estorbosDe,
  type Mundo,
  nivelEn,
  PASO,
  type Punto,
  ponerHora,
  RADIO_JUGADOR,
  reunirEstorbos,
  SUBIDA_MAXIMA,
  solidosDe,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { anillo } from './suelo/parque-caldas.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { partes: suelo } = relieve;
const deCiudad = reunirEstorbos(popayan, relieve, proyeccion);
const { negocios } = deCiudad;
/** Con todos los negocios abiertos y toda la gente: es cuando más estorba la ciudad. */
const estorbos: Estorbos = {
  muros: deCiudad.muros,
  postes: [...deCiudad.postes, ...deCiudad.personas, ...negocios.flatMap(({ postes }) => postes)],
};
const choques = crearChoques(estorbos);
const cerrados = crearChoques(deCiudad);
const inicio = crearMundo(popayan);

/** Camina derecho a cada punto y devuelve lo que se demoró y todo lo que pisó. */
function recorrer(
  puntos: readonly Punto[],
  correr = false,
  desde: Punto = inicio.jugador,
  con = choques,
) {
  let mundo: Mundo = { ...inicio, jugador: { ...inicio.jugador, ...desde } };
  const pisadas: Punto[] = [mundo.jugador];
  const llegadas = puntos.map((punto) => {
    const desde = mundo.jugador;
    const directo = Math.hypot(punto.x - desde.x, punto.z - desde.z) / (correr ? 5.25 : 1.7);
    const antes = mundo.paso;
    // Medio metro de margen: el punto puede caer sobre un poste.
    while (Math.hypot(punto.x - mundo.jugador.x, punto.z - mundo.jugador.z) > 0.5) {
      const { x, z } = mundo.jugador;
      const rumbo = Math.atan2(punto.x - x, z - punto.z);
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr }, { choques: con });
      pisadas.push(mundo.jugador);
      if ((mundo.paso - antes) * PASO > directo * 2 + 3) return Number.POSITIVE_INFINITY;
    }
    return ((mundo.paso - antes) * PASO) / directo;
  });
  return { llegadas, pisadas };
}

/** Metros que el jugador se mete en el estorbo más cercano; negativo si le sobra espacio. */
const metidoEn = ({ x, z }: Punto, { muros, postes }: Estorbos = estorbos) =>
  Math.max(
    ...muros.map(([a, b]) => {
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const parte = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
      const t = Math.min(Math.max(parte, 0), 1);
      return RADIO_JUGADOR - Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    }),
    ...postes.map(
      ({ centro, radio }) => RADIO_JUGADOR + radio - Math.hypot(centro.x - x, centro.z - z),
    ),
  );

describe('caminar por el parque', () => {
  test('empieza en un sitio despejado, a ras de piso', () => {
    expect(metidoEn(inicio.jugador)).toBeLessThan(-1);
    expect(nivelEn(suelo, inicio.jugador)).toBe(0);
  });

  test('arranca mirando a la Catedral, sin nada que la tape', () => {
    const catedral = popayan.edificios.find(({ id }) => id === 'edificio-197016003');
    const { x, z, rumbo } = inicio.jugador;
    /** Grados a la derecha de la mirada, y metros. */
    const ver = (punto: Punto) => {
      const giro = Math.atan2(punto.x - x, z - punto.z) - rumbo;
      const grados = (Math.atan2(Math.sin(giro), Math.cos(giro)) * 180) / Math.PI;
      return { grados, lejos: Math.hypot(punto.x - x, punto.z - z) };
    };
    // La fachada va entre las dos primeras esquinas del contorno.
    const [a, b] = (catedral?.contorno ?? []).slice(0, 2).map((en) => ver(proyeccion.aMetros(en)));
    if (!a || !b) throw new Error('Falta la Catedral');
    const [izquierda, derecha] = [Math.min(a.grados, b.grados), Math.max(a.grados, b.grados)];
    expect(Math.abs(izquierda + derecha)).toBeLessThan(2);
    // En un celular parado caben unos 19,5 grados a cada lado.
    expect(derecha).toBeLessThan(19.5);
    // Las luces de piso van a ras y las matas rayadas no pasan de 40 cm: no tapan nada.
    const bajos = ['luces-de-piso', 'mata-rayada'];
    const objetos = popayan.objetos?.filter(({ modelo }) => !bajos.includes(modelo)) ?? [];
    const altos = [...(popayan.arboles ?? []), ...objetos].filter(({ en }) => {
      const { grados, lejos } = ver(proyeccion.aMetros(en));
      return grados > izquierda && grados < derecha && lejos < Math.min(a.lejos, b.lejos);
    });
    expect(altos.map(({ id }) => id)).toEqual([]);
  });

  test.each([
    ['caminando', 'abierto', false, choques],
    ['corriendo', 'abierto', true, choques],
    ['corriendo', 'cerrado', true, cerrados],
  ])('da la vuelta completa %s, con todo %s, sin quedarse pegado', (_, _estado, correr, con) => {
    const calle = anillo.find(({ id }) => id === 'anillo-calle');
    const esquinas = (calle?.contorno ?? []).map(proyeccion.aMetros);
    // Por la mitad de la calle que rodea el parque.
    const vuelta = [...esquinas, ...esquinas.slice(0, 1)].map(({ x, z }) => ({
      x: x * 0.93,
      z: z * 0.93,
    }));
    const { llegadas, pisadas } = recorrer(vuelta, correr, inicio.jugador, con);
    expect(vuelta).toHaveLength(5);
    expect(Math.max(...llegadas)).toBeLessThan(1.4);
    for (const pisada of pisadas.filter((_, i) => i % 20 === 0)) {
      expect(metidoEn(pisada, con === choques ? estorbos : deCiudad)).toBeLessThan(0.01);
    }
  });

  test('atraviesa las jardineras y nunca encuentra un escalón que no se pueda subir', () => {
    const { llegadas, pisadas } = recorrer([
      { x: 38, z: -14 },
      { x: -38, z: -14 },
    ]);
    const niveles = pisadas.map((pisada) => nivelEn(suelo, pisada));
    const escalones = niveles.map((nivel, i) => Math.abs(nivel - (niveles[i - 1] ?? nivel)));
    expect(Math.max(...llegadas)).toBeLessThan(2);
    expect(Math.max(...niveles)).toBeGreaterThan(0.25);
    expect(Math.max(...escalones)).toBeLessThanOrEqual(SUBIDA_MAXIMA);
    expect(Math.max(...suelo.map(({ nivel }) => nivel))).toBeLessThanOrEqual(SUBIDA_MAXIMA);
  });

  test('entra a los dos portales y sus pilares detienen', () => {
    for (const id of ['edificio-558076636', 'edificio-558076637']) {
      const edificio = popayan.edificios.find((uno) => uno.id === id);
      if (!edificio) throw new Error(`Falta ${id}`);
      const { postes } = estorbosDe(edificio, popayan.estilo, proyeccion);
      expect(postes.length).toBeGreaterThanOrEqual(7);
      const [a, b] = postes;
      if (!a || !b) continue;
      const largo = Math.hypot(b.centro.x - a.centro.x, b.centro.z - a.centro.z);
      const [ux, uz] = [(b.centro.x - a.centro.x) / largo, (b.centro.z - a.centro.z) / largo];
      const adentro = uz > 0 ? { x: uz, z: -ux } : { x: -uz, z: ux };
      const cruzar = (s: number) => {
        const en = (hondo: number) => ({
          x: a.centro.x + ux * s + adentro.x * hondo,
          z: a.centro.z + uz * s + adentro.z * hondo,
        });
        const llega = choques.mover(en(-1.5), en(6), RADIO_JUGADOR);
        return (llega.x - a.centro.x) * adentro.x + (llega.z - a.centro.z) * adentro.z;
      };
      expect(cruzar(largo / 2)).toBeGreaterThan(1.5);
      expect(cruzar(largo / 2)).toBeLessThan(3);
      expect(cruzar(0)).toBeLessThan(0);
    }
  });

  test('los corredores de los dos bancos se caminan derecho', () => {
    // Desde el costado de la Alcaldía, entre el muro y los pilares, hasta el final del portal del Banco de Occidente.
    const { llegadas, pisadas } = recorrer([{ x: 43.6, z: 48.8 }], false, { x: 58.3, z: 5.2 });
    expect(Math.max(...llegadas)).toBeLessThan(1.1);
    for (const pisada of pisadas) expect(metidoEn(pisada)).toBeLessThan(0.01);
  });

  test('la Alcaldía va a ras de las columnas de Bancolombia', () => {
    // En línea recta por el andén, pegado al muro y a los pilares.
    const { llegadas, pisadas } = recorrer([{ x: 48.6, z: 27.5 }], false, { x: 68.2, z: -31 });
    expect(Math.max(...llegadas)).toBeLessThan(1.1);
    for (const pisada of pisadas) expect(metidoEn(pisada)).toBeLessThan(0.01);
  });

  test('bancas, faroles, monumento, puestos y troncos no se atraviesan', () => {
    const redondos = [
      ...solidosDe(popayan, proyeccion),
      ...(popayan.arboles ?? []).map(({ en, radioTronco }) => ({
        centro: proyeccion.aMetros(en),
        radio: radioTronco,
      })),
    ];
    expect(redondos.length).toBeGreaterThan(150);
    for (const { centro, radio } of redondos) {
      // Lo que queda a más de seis metros no puede tocar ninguno de los ocho puntos de salida.
      const cerca = {
        muros: estorbos.muros.filter(
          (muro) => metidoEn(centro, { muros: [muro], postes: [] }) > -6,
        ),
        postes: estorbos.postes.filter(
          (poste) => metidoEn(centro, { muros: [], postes: [poste] }) > -6,
        ),
      };
      for (let i = 0; i < 8; i++) {
        const angulo = (i * Math.PI) / 4;
        const desde = {
          x: centro.x + Math.cos(angulo) * (radio + 3),
          z: centro.z + Math.sin(angulo) * (radio + 3),
        };
        if (metidoEn(desde, cerca) > 0) continue;
        const llega = choques.mover(desde, centro, RADIO_JUGADOR);
        expect(Math.hypot(llega.x - centro.x, llega.z - centro.z)).toBeGreaterThan(
          radio + RADIO_JUGADOR - 0.01,
        );
      }
    }
  });

  test('los chuzos llegan a las 5, se van a las 9 y no encierran a nadie', () => {
    const quieto = { adelante: 0, lado: 0, rumbo: 0, correr: false };
    const alas = (hora: number, jugador = inicio.jugador) =>
      ponerHora({ ...inicio, jugador }, hora, negocios).abiertos.filter((una) => una === 'chuzos');
    expect([9, 16.5, 17, 20.9, 21].map((hora) => alas(hora))).toEqual([
      [],
      [],
      ['chuzos'],
      ['chuzos'],
      [],
    ]);
    const chuzos = negocios.find(({ clave }) => clave === 'chuzos');
    if (!chuzos) throw new Error('Faltan los chuzos');
    // Asador, mesa y quien vende. Los dos clientes van y vienen.
    expect(chuzos.postes).toHaveLength(4);
    expect(deCiudad.personas.filter(({ negocio }) => negocio === 'chuzos')).toHaveLength(2);
    for (const { centro } of chuzos.postes) {
      const encima = { ...centro, rumbo: 0 };
      expect(alas(17, encima)).toEqual([]);
      const espera = avanzar({ ...inicio, jugador: encima, hora: 17 }, quieto, {
        choques: cerrados,
        negocios: [chuzos],
      });
      expect(espera).toMatchObject({ jugador: encima, abiertos: [] });
    }
  });

  test('corriendo sin rumbo diez minutos, nunca se mete en nada ni se sale', () => {
    let mundo = inicio;
    let rumbo = 0;
    const visitados = new Set<string>();
    for (let i = 0; i < 36_000; i++) {
      // Un giro cada segundo, siempre el mismo recorrido.
      if (i % 60 === 0) rumbo += Math.sin(i * 12.9898) * 2;
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: true }, { choques });
      const { x, z } = mundo.jugador;
      visitados.add(`${Math.round(x / 10)},${Math.round(z / 10)}`);
      if (i % 100 === 0) expect(metidoEn(mundo.jugador)).toBeLessThan(0.01);
    }
    expect(visitados.size).toBeGreaterThan(40);
  });
});
