import { expect, test } from 'vitest';
import { leerApodo, leerInstagram, leerPresentacion } from './apodo.ts';

test.each([
  'Ana',
  'Ñoño',
  'María José',
  'J.R. Pérez',
  'sol_y-sombra',
  'Lucho 99',
  'João',
  'Yi',
  'abcdefghijklmnop',
  // Traen una grosería por dentro, pero no lo son.
  'Computador',
  'Penélope',
  'Vergara',
  'Maricarmen',
  'Maricela',
  'Vehículo',
  'Ignazio',
  'Diputado',
  'Putumayo',
  'Mier Darío',
  'Cono Sur',
  'Ana.Maria',
  'Dr. Comba',
])('«%s» sirve de apodo', (apodo) => {
  expect(leerApodo(apodo)).toBe(apodo);
});

test('quita los espacios de sobra y junta las tildes sueltas', () => {
  expect(leerApodo('  Ana   Sofi  ')).toBe('Ana Sofi');
  expect(leerApodo('Jose\u0301')).toBe('José');
});

test.each([
  ['muy corto', 'A'],
  ['muy largo', 'abcdefghijklmnopq'],
  ['enorme', 'a'.repeat(100_000)],
  ['vacío', ''],
  ['solo espacios', '     '],
  ['sin letras', '...--__'],
  ['solo números', '12345'],
  ['HTML', '<b>Ana</b>'],
  ['una entidad', 'Ana&lt;'],
  ['comillas', 'Ana" x="'],
  ['arroba', '@ana'],
  ['enlace', 'http://a.co'],
  ['dominio', 'visita.com'],
  ['dominio con espacio', 'visita .com'],
  ['dominio con mayúsculas', 'Visita.CO'],
  ['www', 'www.visita'],
  ['espacio de ancho cero', 'An\u200Ba'],
  ['marca al final', 'Ana\uFEFF'],
  ['texto al revés', '\u202EanA'],
  ['espacio raro', 'Ana\u00A0Sol'],
  ['espacio invisible de Corea', '\u3164\u3164'],
  ['salto de renglón', 'Ana\nSol'],
  ['letra de otro alfabeto', 'Аna'],
  ['letras montadas', 'A\u0336n\u0336a\u0336'],
  ['emoji', 'Ana 🌞'],
  ['nulo', null],
  ['número', 42],
  ['lista', ['Ana']],
  ['objeto', { toString: () => 'Ana' }],
])('no acepta un apodo con %s', (_, dato) => {
  expect(leerApodo(dato)).toBeUndefined();
});

test.each([
  'puta',
  'PUTAS',
  'Put4',
  'pu7a',
  'puuutaaa',
  'p.u.t.a',
  'p u t a',
  'Ana puta',
  'puta123',
  '1puto',
  'm1erd4',
  'superMierda',
  'kulo',
  'Coño',
  'maricón',
  'hijueputa',
  'g0n0rrea',
  'malparido',
  'hu3vón',
])('no acepta la grosería «%s»', (apodo) => {
  expect(leerApodo(apodo)).toBeUndefined();
});

test.each([
  ['@usuario.ejemplo', 'usuario.ejemplo'],
  ['Usuario_Ejemplo', 'usuario_ejemplo'],
  [' a ', 'a'],
  ['a'.repeat(30), 'a'.repeat(30)],
])('del Instagram «%s» queda «%s»', (escrito, usuario) => {
  expect(leerInstagram(escrito)).toBe(usuario);
});

test.each([
  '',
  '@',
  '@@ana',
  'a'.repeat(31),
  'ana sol',
  'añil',
  'ana-sol',
  '.',
  '..',
  'ana..sol',
  '.ana',
  'ana.',
  'instagram.com',
  'www.instagram.com',
  'instagram.com/ana',
  'https://instagram.com/ana',
  'ana/../otro',
  'ana?x=1',
  'ana#x',
  'ana%2f',
  'javascript:alert(1)',
  '<img src=x>',
  'ana\u200B',
  'puta',
  null,
  7,
  ['ana'],
])('no acepta el Instagram %j', (dato) => {
  expect(leerInstagram(dato)).toBeUndefined();
});

test('una presentación solo lleva lo suyo', () => {
  const de = { apodo: 'Ana', instagram: '@Ana', id: 'ajeno', admin: true };
  expect(leerPresentacion(de)).toEqual({ apodo: 'Ana', instagram: 'ana' });
  expect(leerPresentacion({ apodo: 'Ana' })).toEqual({ apodo: 'Ana' });
});

test.each([
  ['lo que se escogió', { piel: 'morena', arriba: 'rojo' }, { piel: 'morena', arriba: 'rojo' }],
  ['solo claves del vestuario', { piel: '<b>', arriba: 7, pelo: { valor: 1 } }, {}],
  ['nada de más', { piel: 'morena', truco: 'x', altura: 90 }, { piel: 'morena' }],
  ['un personaje aunque mande basura', 'hola', {}],
  ['un personaje aunque mande null', null, {}],
])('del personaje pasa %s', (_, personaje, queda) => {
  const primeras = leerPresentacion({ apodo: 'Ana', personaje: {} })?.personaje;
  const leido = leerPresentacion({ apodo: 'Ana', personaje })?.personaje;
  expect(primeras).toBeDefined();
  expect(leido).toEqual({ ...primeras, ...queda });
});

test.each([
  null,
  'Ana',
  [],
  {},
  { apodo: '' },
  { apodo: 'Ana', instagram: '' },
  { apodo: 'Ana', instagram: null },
  { instagram: 'ana' },
])('no acepta la presentación %j', (dato) => {
  expect(leerPresentacion(dato)).toBeUndefined();
});
