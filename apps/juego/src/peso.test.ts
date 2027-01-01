import { type Inventario, inventariar, type Peso } from '@popatown/core/inventario';
import { popayan } from '@popatown/popayan';
import { expect, test } from 'vitest';

/**
 * Lo que puede pesar la ciudad. El 31 de diciembre de 2026 tenía 1.192.000 triángulos y 73,3 MB. El margen es lo que
 * pesan los dos edificios más cargados, el teatro y San Francisco: cabe trabajo normal, y lo grande se decide antes.
 */
const TOPES: Peso = { triangulos: 1_223_000, megas: 75.8 };
const CUANTOS = 10;

const escribir = (valor: number, decimales = 0) =>
  valor.toLocaleString('es-CO', { maximumFractionDigits: decimales });
const renglon = (nombre: string, { triangulos, megas }: Peso) =>
  `  ${escribir(megas, 2)} MB y ${escribir(triangulos)} triángulos: ${nombre}`;

/** Nada si cabe. Si no, qué se pasó, por cuánto y qué es lo que más pesa. */
async function explicarExceso(inventario: Inventario, topes: Peso): Promise<string | undefined> {
  const { triangulos, megas, partes } = inventario;
  const excesos = [];
  if (triangulos > topes.triangulos) {
    excesos.push(
      `La ciudad tiene ${escribir(triangulos)} triángulos y el tope es ${escribir(topes.triangulos)}: se pasa por ${escribir(triangulos - topes.triangulos)}.`,
    );
  }
  if (megas > topes.megas) {
    excesos.push(
      `Las mallas pesan ${escribir(megas, 2)} MB y el tope es ${escribir(topes.megas, 2)}: se pasan por ${escribir(megas - topes.megas, 2)}.`,
    );
  }
  if (excesos.length === 0) return undefined;
  const por = megas > topes.megas ? 'megas' : 'triangulos';
  const pesados = (await inventario.detallar())
    .toSorted((a, b) => b[por] - a[por])
    .slice(0, CUANTOS);
  return [
    ...excesos,
    'Por partes:',
    ...Object.entries(partes).map(([nombre, peso]) => renglon(nombre, peso)),
    'Lo que más pesa:',
    ...pesados.map(({ nombre, ...peso }) => renglon(nombre, peso)),
    'Si vale la pena, los topes se suben en apps/juego/src/peso.test.ts.',
  ].join('\n');
}

const ciudad = await inventariar(popayan);

test('la ciudad cabe en los topes de triángulos y de megas', async () => {
  const exceso = await explicarExceso(ciudad, TOPES);
  if (exceso) expect.fail(exceso);
});

test('si se pasa, dice qué, por cuánto y quiénes pesan más', async () => {
  const justo = { triangulos: ciudad.triangulos - 1000, megas: ciudad.megas };
  const exceso = await explicarExceso(ciudad, justo);
  expect(exceso).toContain('triángulos y el tope es');
  expect(exceso).toContain('se pasa por 1.000.');
  expect(exceso).not.toContain('Las mallas pesan');
  expect(exceso).toMatch(/Lo que más pesa:\n {2}[\d,]+ MB y [\d.]+ triángulos: \S+/);
});
