import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ARCHIVOS, ponerSitio, SITIO } from './sitio.ts';

const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const pagina = ponerSitio(leer('../index.html'));

test('la dirección pública sale de un solo lugar', () => {
  for (const ruta of ['../index.html', ...ARCHIVOS]) {
    expect(leer(ruta), ruta).toContain('%SITIO%');
    expect(leer(ruta), ruta).not.toContain(SITIO);
  }
  expect(pagina).toContain(`<link rel="canonical" href="${SITIO}/" />`);
});

test('el README enlaza la dirección pública', () => {
  expect(leer('../../../README.md')).toContain(`(${SITIO})`);
});

test('los datos estructurados son JSON válido y usan la dirección pública', () => {
  const datos = pagina.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? '';
  expect(JSON.parse(datos)).toMatchObject({
    '@graph': [{ '@type': 'WebSite', url: `${SITIO}/` }, { '@type': 'VideoGame' }, {}],
  });
});
