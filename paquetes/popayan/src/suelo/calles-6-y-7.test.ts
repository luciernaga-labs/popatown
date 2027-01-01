import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { calle6, calle7 } from './calles-6-y-7.ts';
import { medirCalles } from './medir.ts';

const medida = medirCalles(popayan);
/** Metros que puede variar algo que va parejo. */
const HOLGURA = 0.05;
/** Metros desde cada esquina en los que el muro puede ir en chaflán. */
const CHAFLAN = 5;

const casos = [calle6, calle7].map((calle) => {
  const { nombre, esquinas } = calle;
  const xs = esquinas.map(({ x }) => x);
  const [occidente, oriente] = [Math.min(...xs) - 5, Math.max(...xs) + 5];
  const adentro = ({ x }: { readonly x: number }) => x > occidente && x < oriente;
  /** La cuadra de los datos en la que cae ese punto. */
  const pedida = (x: number) => calle.cuadras[esquinas.findLastIndex((otra) => otra.x > x)];
  return { nombre, calle, adentro, pedida };
});

test.each(casos)('$nombre: ningún andén se angosta', ({ nombre, adentro, pedida, calle }) => {
  const cuadras = medida.cuadras.filter(
    (cuadra) => cuadra.nombre === nombre && adentro(cuadra.a) && adentro(cuadra.b),
  );
  expect(cuadras).toHaveLength(calle.cuadras.length);
  const angostos = cuadras.flatMap((cuadra) => {
    const { anden = 0 } = pedida((cuadra.a.x + cuadra.b.x) / 2) ?? {};
    return cuadra.paradas
      .filter(({ avance }) => avance > CHAFLAN && avance < cuadra.largo - CHAFLAN)
      .flatMap(({ en, izquierda, derecha }) =>
        [izquierda, derecha].flatMap((lado) =>
          lado && lado.anden < anden - HOLGURA
            ? [`${cuadra.entre.join(' a ')} en ${en.x.toFixed(0)}: ${lado.anden.toFixed(2)} m`]
            : [],
        ),
      );
  });
  expect(angostos).toEqual([]);
});

test.each(casos)('$nombre: el eje no se corre en ningún cruce', ({ nombre, adentro }) => {
  const suyos = medida.empalmes.filter((cruce) => cruce.nombre === nombre && adentro(cruce.en));
  expect(suyos.length).toBeGreaterThan(8);
  expect(suyos.filter(({ corrido }) => corrido > HOLGURA)).toEqual([]);
});
