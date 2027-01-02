import { describe, expect, test } from 'vitest';
import type { Dibujo } from '../ciudad/contrato.ts';
import { NEUTRO, pintarDibujo } from './dibujos.ts';
import { pintarEmpedrado } from './empedrado.ts';

const LADO = 256;
const DIBUJOS: Readonly<Record<Dibujo['tipo'] | 'viejos' | 'surcos' | 'botones', Dibujo>> = {
  baldosas: { tipo: 'baldosas', motivo: 'ondas', lado: 0.4, junta: 0.02 },
  surcos: { tipo: 'baldosas', motivo: 'surcos', lado: 0.4, junta: 0.02 },
  botones: { tipo: 'baldosas', motivo: 'botones', lado: 0.4, junta: 0.02 },
  losas: { tipo: 'losas', hiladas: [0.4, 0.25], largo: 0.6, junta: 0.02, variacion: 0.08 },
  losetas: {
    tipo: 'losetas',
    motivo: 'abanico',
    lado: 0.5,
    franjas: [0.25, 1, 0.25],
    cruzada: { cada: 1.1, ancho: 0.1 },
    cinta: 0xffffff,
  },
  ladrillos: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.01 },
  viejos: {
    tipo: 'ladrillos',
    ancho: 0.1,
    largo: 0.2,
    junta: 0.01,
    viejos: { variacion: 0.2, otro: 0xaa6644 },
  },
  empedrado: {
    tipo: 'empedrado',
    largo: 0.08,
    ancho: 0.15,
    junta: 0.006,
    mortero: 0xaaa494,
    variacion: 0.2,
  },
  cesped: { tipo: 'cesped', tierra: 0, calvas: 0.1 },
  moldura: { tipo: 'moldura', alto: 0.4, tapa: 0.1, color: 0 },
  rayas: {
    tipo: 'rayas',
    ancho: 2,
    cada: 4,
    rayas: [{ entre: [0.8, 1.2], pinta: 2 }],
    pintura: 0xffffff,
    gasto: 0,
  },
};
/** La claridad y el segundo color en un punto, en metros. */
const leer = (dibujo: Dibujo) => {
  const { largo, ancho, datos } = pintarDibujo(dibujo, LADO);
  return (u: number, v: number) => {
    const donde = (Math.floor((v / ancho) * LADO) * LADO + Math.floor((u / largo) * LADO)) * 2;
    return { claridad: datos[donde] ?? 0, otro: datos[donde + 1] ?? 0 };
  };
};

describe.each(Object.entries(DIBUJOS))('%s', (_, dibujo) => {
  const muestra = pintarDibujo(dibujo, LADO);

  test('sale igual cada vez', () => {
    const { datos, ...otra } = pintarDibujo(dibujo, LADO);
    expect(otra).toEqual({ ...muestra, datos: undefined });
    // Comparados con `toEqual`, si no son iguales Vitest tarda minutos en escribir la diferencia.
    expect(datos.findIndex((dato, i) => dato !== muestra.datos[i])).toBe(-1);
  });

  test('se repite sin que se note dónde', () => {
    const { datos, eje } = muestra;
    const brinco = (a: number, b: number, dato: (i: number) => number) => {
      let suma = 0;
      for (let i = 0; i < LADO; i++)
        suma += Math.abs((datos[dato(i) + a] ?? 0) - (datos[dato(i) + b] ?? 0));
      return suma / LADO;
    };
    const aLoLargo = (a: number, b: number) => brinco(a * 2, b * 2, (i) => i * LADO * 2);
    const aLoAncho = (a: number, b: number) => brinco(a * LADO * 2, b * LADO * 2, (i) => i * 2);
    for (const entre of eje === undefined ? [aLoLargo, aLoAncho] : [aLoLargo]) {
      const adentro = Array.from({ length: LADO - 1 }, (_, i) => entre(i, i + 1));
      expect(entre(LADO - 1, 0)).toBeLessThanOrEqual(Math.max(...adentro));
    }
  });

  test('de lejos se ve del color que tiene en los datos', () => {
    const claridades = muestra.datos.filter((_, i) => i % 2 === 0);
    const media = claridades.reduce((suma, una) => suma + una, 0) / claridades.length;
    expect(media / NEUTRO).toBeGreaterThan(0.7);
    expect(media / NEUTRO).toBeLessThan(1.1);
  });
});

test('las losas van en hiladas del ancho pedido, separadas por una junta oscura', () => {
  const en = leer(DIBUJOS.losas);
  const enFila = (v: number) =>
    Array.from({ length: 40 }, (_, i) => en(i * 0.1, v).claridad).reduce((a, b) => a + b) / 40;
  expect(enFila(0.399)).toBeLessThan(enFila(0.2) * 0.8);
  expect(enFila(0.2)).toBeGreaterThan(NEUTRO * 0.85);
  expect(enFila(0.52)).toBeGreaterThan(NEUTRO * 0.85);
});

test('la junta de las losas también puede ser de mortero claro', () => {
  const en = leer({
    tipo: 'losas',
    hiladas: [0.4],
    largo: 0.6,
    junta: 0.02,
    variacion: 0,
    tonoDeJunta: 1.2,
  });
  expect(en(0.5, 0.399).claridad).toBeGreaterThan(en(0.5, 0.2).claridad);
});

test('las losas rotas llevan rajas oscuras en la mitad, y las enteras no', () => {
  const oscuros = (rotas: number) => {
    const en = leer({
      tipo: 'losas',
      hiladas: [2],
      largo: 2,
      junta: 0.02,
      variacion: 0,
      rotas,
    });
    return Array.from({ length: 800 }, (_, i) => en(i * 0.01, 1).claridad).filter(
      (claridad) => claridad < NEUTRO * 0.8,
    ).length;
  };
  // Cuatro losas: cada raja suma unos dos centímetros a los de su junta.
  expect(oscuros(1)).toBeGreaterThan(oscuros(0) + 4);
});

test('las losetas quedan entre cintas a lo largo y a lo ancho', () => {
  const en = leer(DIBUJOS.losetas);
  expect(en(0.5, 0.1).otro).toBe(255);
  expect(en(0.5, 1.4).otro).toBe(255);
  expect(en(0.01, 0.7).otro).toBe(255);
  expect(en(0.5, 0.7).otro).toBe(0);
});

test('las baldosas son cuadradas: su junta oscura va cada lado, en los dos sentidos', () => {
  const en = leer(DIBUJOS.botones);
  for (const lejos of [0.15, 0.55, 0.95]) {
    expect(en(0.401, lejos).claridad).toBeLessThan(NEUTRO * 0.7);
    expect(en(lejos, 0.401).claridad).toBeLessThan(NEUTRO * 0.7);
  }
  expect(en(0.45, 0.45).claridad).toBeGreaterThan(NEUTRO * 0.8);
});

test('los surcos van derechos a lo largo y las ondas cambian de sitio', () => {
  const oscuros = (dibujo: Dibujo, u: number) => {
    const en = leer(dibujo);
    return Array.from({ length: 50 }, (_, i) => en(u, 0.03 + i * 0.007).claridad < NEUTRO * 0.8);
  };
  expect(oscuros(DIBUJOS.surcos, 0.1)).toEqual(oscuros(DIBUJOS.surcos, 0.3));
  expect(oscuros(DIBUJOS.baldosas, 0.1)).not.toEqual(oscuros(DIBUJOS.baldosas, 0.3));
});

test('unas baldosas van cortadas en dos y las demás enteras', () => {
  const cortadas = (partidas: number) => {
    const en = leer({ tipo: 'baldosas', motivo: 'lisas', lado: 0.4, junta: 0.02, partidas });
    return Array.from({ length: 64 }, (_, i) => {
      const [u, v] = [(i % 8) * 0.4, Math.floor(i / 8) * 0.4];
      // Lejos de las orillas: ahí solo puede haber la junta del corte.
      const oscura = Math.min(en(u + 0.1, v + 0.2).claridad, en(u + 0.2, v + 0.1).claridad);
      return oscura < NEUTRO * 0.8;
    }).filter(Boolean).length;
  };
  expect(cortadas(0)).toBe(0);
  expect(cortadas(0.4)).toBeGreaterThan(12);
  expect(cortadas(0.4)).toBeLessThan(40);
});

test('la moldura tiene su sombra justo debajo de la tapa', () => {
  const en = leer(DIBUJOS.moldura);
  expect(en(0.5, 0.11).claridad).toBeLessThan(en(0.5, 0.05).claridad * 0.7);
  expect(en(0.5, 0.11).claridad).toBeLessThan(en(0.5, 0.3).claridad * 0.7);
});

test('la piedra partida se repite exacta y tiene las caras más planas que la rodada', () => {
  // Sus juntas son tan nítidas que la prueba de la costura dependería de dónde caiga cada una.
  const muestraDe = (partida: boolean) => {
    const { largo, ancho, pintor } = pintarEmpedrado(
      {
        tipo: 'empedrado',
        largo: 0.2,
        ancho: 0.3,
        junta: 0.012,
        mortero: 0,
        variacion: 0,
        partida,
      },
      LADO,
    );
    const claridad = (u: number, v: number) => {
      const tinta = { claridad: 0, otro: 0 };
      pintor(u, v, tinta);
      return tinta.claridad;
    };
    const puntos = Array.from({ length: 2000 }, (_, i) => ({
      u: ((i * 0.618) % 1) * largo,
      v: (i / 2000) * ancho,
    }));
    return { largo, ancho, claridad, puntos };
  };
  const { largo, ancho, claridad, puntos } = muestraDe(true);
  for (const { u, v } of puntos) {
    expect(claridad(u + largo, v)).toBeCloseTo(claridad(u, v), 9);
    expect(claridad(u, v + ancho)).toBeCloseTo(claridad(u, v), 9);
  }
  const planas = (de: ReturnType<typeof muestraDe>) => {
    const mayor = Math.max(...de.puntos.map(({ u, v }) => de.claridad(u, v)));
    return de.puntos.filter(({ u, v }) => de.claridad(u, v) > mayor * 0.99).length;
  };
  expect(planas(muestraDe(true))).toBeGreaterThan(planas(muestraDe(false)) * 1.5);
});

test('las rayas van a trazos y solo donde se pintan', () => {
  const raya = leer(DIBUJOS.rayas);
  expect(raya(1, 1).otro).toBeGreaterThan(200);
  expect(raya(3, 1).otro).toBe(0);
  expect(raya(1, 0.4).otro).toBe(0);
});
