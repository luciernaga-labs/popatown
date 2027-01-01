import { describe, expect, test } from 'vitest';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import {
  type Alrededor,
  abrirVenta,
  avanzarVenta,
  cuantoAtiende,
  type EnVenta,
  entregaEnCurso,
  estaComprando,
  loQueLleva,
  lugarDeCliente,
  ponerVentas,
} from './compra.ts';
import { type Caminante, dondeEsta } from './persona.ts';
import { crearRelevo } from './relevo.ts';
import type { Ocupante } from './sitio.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const colores = {
  cielo: 0,
  suelo: 0,
  via: 0,
  muro: 0,
  techo: 0,
  carpinteria: 0,
  hierro: 0,
  piedra: 0,
};
const empuja: Caminante = {
  id: 'carrito',
  personaje: 'ana',
  recorrido: {
    tipo: 'ruta',
    desde: { x: -20, z: -1.6 },
    hasta: { x: 0, z: -1.6 },
    largo: 20,
    nivel: 0,
  },
  velocidad: 1,
  fase: 1.4,
  empuja: 'carro',
};
/** La ventana está en el origen y quien vende, al norte. La fila viene del sur. */
const crear = (vende = 'vende', clientes = 5): EnVenta => {
  const ciudad: Ciudad = {
    id: 'prueba',
    nombre: 'Prueba',
    origen: [0, 0],
    estilo: { pisosPorDefecto: 2, alturaPiso: 3, colores },
    edificios: [],
    vias: [],
    gente: {
      personajes: {},
      densidad: 1,
      alcance: 100,
      semilla: 1,
      puestos: [{ id: 'vende', en: en(0, -1.6), giro: 180, personaje: 'ana' }],
      ventas: [
        {
          id: 'helados',
          negocio: 'helados',
          vende,
          prepara: 'girar',
          vuelta: [en(0, 0), en(3, 1), en(10, 2), en(10, 8), en(0, 8)],
          fila: 3,
          clientes: Array.from({ length: clientes }, (_, i) => ({
            personaje: 'ana',
            descansa: i < 3 ? en(4 + i * 2, 3) : en(4 + (i - 3) * 2, 9.5),
          })),
          segundos: { prepara: 8, dura: 30 },
          lleva: { forma: 'raso', vaso: 0, contenido: [0] },
        },
      ],
    },
    creditos: [],
  };
  const [puesta] = ponerVentas(ciudad, [], proyeccion, [empuja]);
  if (!puesta) throw new Error('Falta la venta');
  return abrirVenta(puesta);
};
const NORMAL: Alrededor = { abierto: true, lluvia: 0, esta: () => true };
const PASO = 1 / 15;
const pasar = (venta: EnVenta, segundos: number, como = NORMAL, mirar = () => {}) => {
  for (let t = 0; t < segundos; t += PASO) {
    avanzarVenta(venta, PASO, como);
    mirar();
  }
};
const compras = ({ clientes }: EnVenta) => clientes.map((uno) => uno.compras);
const vendidas = (venta: EnVenta) => compras(venta).reduce((suma, una) => suma + una, 0);

describe.each([
  ['un puesto fijo', 'vende'],
  ['un carrito que va y viene', 'carrito'],
])('comprar en %s', (_, vende) => {
  test('en una hora nadie queda pegado, ni se salta un paso, ni pasa por encima de otro', () => {
    const venta = crear(vende);
    // Quien llega y no encuentra fila pasa de una.
    const sigue: Record<string, readonly string[]> = {
      descansa: ['va'],
      va: ['fila', 'atendido'],
      fila: ['atendido'],
      atendido: ['vuelve'],
      vuelve: ['descansa'],
    };
    const antes = venta.clientes.map(({ etapa }) => ({ etapa, desde: 0 }));
    let [maximo, juntos, enFila] = [0, 0, 0];
    let cerca = Number.POSITIVE_INFINITY;
    pasar(venta, 3600, NORMAL, () => {
      for (const [i, { etapa }] of venta.clientes.entries()) {
        const suyo = antes[i];
        if (!suyo) continue;
        if (etapa !== suyo.etapa) {
          expect(sigue[suyo.etapa]).toContain(etapa);
          Object.assign(suyo, { etapa, desde: venta.ahora });
        }
        maximo = Math.max(maximo, venta.ahora - suyo.desde);
      }
      const atendidos = venta.clientes.filter(({ etapa }) => etapa === 'atendido');
      juntos = Math.max(juntos, atendidos.length);
      enFila = Math.max(enFila, venta.cola.length);
      const lugares = venta.clientes.map((_, i) => lugarDeCliente(venta, i));
      for (const [i, a] of lugares.entries()) {
        for (const b of lugares.slice(i + 1))
          cerca = Math.min(cerca, Math.hypot(a.x - b.x, a.z - b.z));
      }
    });
    expect(juntos).toBe(1);
    expect(enFila).toBe(3);
    expect(maximo).toBeLessThan(400);
    expect(cerca).toBeGreaterThan(0.6);
    for (const suyas of compras(venta)) expect(suyas).toBeGreaterThan(4);
  });

  test('nadie salta de un sitio a otro ni gira de golpe', () => {
    const venta = crear(vende);
    let antes = venta.clientes.map((_, i) => lugarDeCliente(venta, i));
    let [salto, gira] = [0, 0];
    pasar(venta, 1800, NORMAL, () => {
      const ahora = venta.clientes.map((_, i) => lugarDeCliente(venta, i));
      for (const [i, a] of antes.entries()) {
        const b = ahora[i];
        if (!b) continue;
        salto = Math.max(salto, Math.hypot(b.x - a.x, b.z - a.z));
        const giro = Math.atan2(Math.sin(b.rumbo - a.rumbo), Math.cos(b.rumbo - a.rumbo));
        gira = Math.max(gira, Math.abs(giro));
      }
      antes = ahora;
    });
    expect(salto).toBeLessThan(1.5 * PASO);
    expect(gira).toBeLessThan(8 * PASO);
  });

  test('cerrado no llega nadie, y los que estaban vuelven a su sitio', () => {
    const venta = crear(vende);
    pasar(venta, 300, { ...NORMAL, abierto: false });
    expect(vendidas(venta)).toBe(0);
    pasar(venta, 100);
    pasar(venta, 1, { ...NORMAL, abierto: false });
    expect(venta.cola).toEqual([]);
    expect(venta.clientes.every(({ etapa }) => etapa === 'descansa')).toBe(true);
    pasar(venta, 600);
    expect(vendidas(venta)).toBeGreaterThan(3);
  });
});

test('cada quien recibe lo suyo, lo lleva un rato y se le acaba', () => {
  const venta = crear('vende', 1);
  const visto: number[] = [];
  let entregas = 0;
  let sinOcupar = false;
  pasar(venta, 400, NORMAL, () => {
    const entrega = entregaEnCurso(venta);
    if (entrega && entrega.pasa > 0 && entrega.pasa < 1) entregas++;
    visto.push(loQueLleva(venta, 0)?.tamano ?? 0);
    if (entrega || loQueLleva(venta, 0)) sinOcupar ||= !estaComprando(venta, 0);
  });
  expect(entregas).toBeGreaterThan(0);
  expect(sinOcupar).toBe(false);
  const lleva = visto.filter((tamano) => tamano > 0).length * PASO;
  const veces = venta.clientes[0]?.compras ?? 0;
  expect(veces).toBeGreaterThan(1);
  expect(lleva / veces).toBeGreaterThan(20);
  expect(lleva / veces).toBeLessThanOrEqual(30.1);
});

test('con lluvia compran menos', () => {
  const [seca, mojada] = [crear(), crear()];
  pasar(seca, 3600);
  pasar(mojada, 3600, { ...NORMAL, lluvia: 1 });
  expect(vendidas(mojada)).toBeLessThan(vendidas(seca) * 0.6);
  expect(vendidas(mojada)).toBeGreaterThan(0);
});

test('si alguien de la fila ya no está, los demás siguen', () => {
  const venta = crear();
  while (venta.cola.length < 2) pasar(venta, 1);
  const [primero] = venta.cola;
  const sin = { ...NORMAL, esta: (cual: number) => cual !== primero };
  pasar(venta, 600, sin);
  expect(vendidas(venta)).toBeGreaterThan(5);
  expect(venta.cola).not.toContain(primero);
});

test('quien empuja el carrito se para siempre en la misma punta y no arranca con gente en la fila', () => {
  const venta = crear('carrito');
  let paradas = 0;
  let parado = false;
  pasar(venta, 1800, NORMAL, () => {
    if (venta.cola.length > 0) expect(venta.paro).toBeDefined();
    const ahora = venta.paro !== undefined;
    if (ahora && !parado) paradas++;
    parado = ahora;
    if (!ahora) return;
    const { x, ritmo } = dondeEsta(empuja, venta.reloj);
    expect(x).toBeCloseTo(-0.5, 5);
    expect(ritmo).toBeCloseTo(0, 5);
  });
  expect(paradas).toBeGreaterThan(5);
  expect(cuantoAtiende(crear('carrito'))).toBe(0);
});

test('con las horas llega otra gente a comprar, pero nadie cambia desde que sale hasta que se le acaba', () => {
  const venta = crear();
  const colores = { piel: [1], pelo: [2], arriba: [3], abajo: [4] };
  const personajes = {
    ana: { altura: 1.6, colores, peso: 1 },
    leo: { altura: 1.8, colores, peso: 1 },
  };
  const personas = venta.puesta.clientes.map(
    ({ id, personaje, descansa }, cual): Ocupante => ({
      id,
      personaje,
      recorrido: { tipo: 'sitio', ...descansa, nivel: 0 },
      negocio: 'helados',
      compra: { venta: 'helados', cual },
    }),
  );
  const a = (horas: number) => ({ mezcla: { desde: 0, pesos: {} }, horas });
  const relevo = crearRelevo({ personajes, semilla: 1 }, a(8));
  relevo.agregar(personas);
  const cambios = personas.map(() => 0);
  let aMitad = 0;
  pasar(venta, 4 * 3600, NORMAL, () => {
    const ocupado = (uno: { readonly id: string }) =>
      estaComprando(
        venta,
        personas.findIndex(({ id }) => id === uno.id),
      );
    const juntos = relevo.pasar(a(8 + venta.ahora / 3600), () => false, ocupado);
    for (const { persona } of juntos.flat()) {
      const cual = personas.findIndex(({ id }) => id === persona.id);
      cambios[cual] = (cambios[cual] ?? 0) + 1;
      if (estaComprando(venta, cual)) aMitad++;
    }
  });
  expect(aMitad).toBe(0);
  expect(Math.min(...cambios)).toBeGreaterThanOrEqual(3);
});
