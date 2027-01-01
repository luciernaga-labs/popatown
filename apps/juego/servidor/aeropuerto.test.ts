import { expect, test } from 'vitest';
import { leerAeropuerto } from './aeropuerto.ts';

/** Así viene un reporte de verdad, sin los campos que no se usan. */
const reporte = (cambios: Record<string, unknown> = {}) => ({
  icaoId: 'SKPP',
  obsTime: 1_798_758_000,
  rawOb: 'METAR SKPP 312300Z 24003KT 200V290 9999 BKN040 22/18 Q1017',
  wspd: 3,
  cover: 'BKN',
  clouds: [{ cover: 'BKN', base: 4000 }],
  ...cambios,
});
const lluvia = (wxString: string) => leerAeropuerto([reporte({ wxString })])?.tiempo.lluvia;

test('traduce nubes, viento y hora de un reporte seco', () => {
  expect(leerAeropuerto([reporte()])).toEqual({
    hora: Date.parse('2026-12-31T23:00:00Z'),
    tiempo: { nublado: 0.75, lluvia: 0, viento: 3 / 25 },
  });
});

test('la lluvia va de llovizna a aguacero', () => {
  const deMenosAMas = ['DZ', '-RA', 'RA', 'TSRA', '+RA'].map(lluvia);
  expect(deMenosAMas).toEqual([0.25, 0.35, 0.65, 0.85, 1]);
  expect(lluvia('+TSRA')).toBe(1);
  expect(lluvia('SHRA BR')).toBe(0.65);
  expect(leerAeropuerto([reporte({ wxString: 'RA' })])?.tiempo.nublado).toBe(1);
});

test('no llueve si es niebla, si pasa cerca o si ya pasó', () => {
  for (const texto of ['FG', 'BR', 'VCSH', 'VCFG', 'VCTS', 'RERA', 'TS']) {
    expect(lluvia(texto), texto).toBe(0);
  }
});

test('manda la nube que más tapa, y sin nubes está despejado', () => {
  const nublado = (cambios: Record<string, unknown>) =>
    leerAeropuerto([reporte(cambios)])?.tiempo.nublado;
  expect(nublado({ cover: 'SCT', clouds: [{ cover: 'FEW' }, { cover: 'SCT' }] })).toBe(0.45);
  expect(nublado({ cover: 'OVX', clouds: [] })).toBe(1);
  expect(nublado({ cover: 'CAVOK', clouds: [] })).toBe(0);
});

test('usa el reporte más reciente, venga en el orden que venga', () => {
  const nuevo = reporte({ obsTime: 1_798_759_000, wxString: 'RA' });
  expect(leerAeropuerto([reporte(), nuevo])?.tiempo.lluvia).toBe(0.65);
  expect(leerAeropuerto([nuevo, reporte()])?.tiempo.lluvia).toBe(0.65);
});

test('un reporte que salió solo no sirve: no informa la lluvia', () => {
  const rawOb = 'METAR SKPP 310900Z AUTO VRB02KT //// FEW003/// SCT006/// BKN007/// 19/19 Q1019';
  expect(leerAeropuerto([reporte({ rawOb })])).toBeUndefined();
});

test('una respuesta que no se entiende no sirve', () => {
  for (const rara of [
    undefined,
    null,
    [],
    {},
    'nada',
    [null],
    [{ obsTime: 'ayer' }],
    [{ obsTime: 1 }],
  ]) {
    expect(leerAeropuerto(rara)).toBeUndefined();
  }
});
