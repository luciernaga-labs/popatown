import { alturaDe } from '../ciudad/altura.ts';
import type { Cupula, Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Malla } from '../malla/malla.ts';
import { type Anillo, orientar } from '../malla/poligonos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { ponerFrente } from './fachada.ts';
import { CAIDA_ALERO, ponerPlano, ponerTeja } from './techo.ts';
import { CURVA_CUPULA, topeCupula } from './volumen.ts';

export function ponerEdificio(
  malla: Malla,
  edificio: Edificio,
  estilo: Estilo,
  proyeccion: Proyeccion,
): void {
  const { contorno, patios = [], fachada } = edificio;
  const anillos = orientar([contorno, ...patios].map((anillo) => anillo.map(proyeccion.aMetros)));
  const altura = alturaDe(edificio, estilo);

  for (const anillo of anillos) ponerMuros(malla, anillo, altura, estilo.colores.muro);
  if (fachada?.techo === 'plano') ponerPlano(malla, anillos, altura, estilo.colores.muro);
  else ponerTeja(malla, anillos, altura, estilo);

  const libre = fachada?.techo === 'plano' ? altura : altura - CAIDA_ALERO;
  for (const frente of fachada?.frentes ?? []) {
    ponerFrente(malla, anillos[0] ?? [], frente, { altura, libre }, estilo);
  }
  if (fachada?.cupula) ponerCupula(malla, fachada.cupula, altura, estilo, proyeccion);
}

function ponerMuros(malla: Malla, anillo: Anillo, altura: number, color: number): void {
  for (const [i, a] of anillo.entries()) {
    const b = anillo[(i + 1) % anillo.length] ?? a;
    const afuera = [b.z - a.z, 0, a.x - b.x] as const;
    malla.cuadro(
      [a.x, 0, a.z],
      [a.x, altura, a.z],
      [b.x, altura, b.z],
      [b.x, 0, b.z],
      afuera,
      color,
    );
  }
}

function ponerCupula(
  malla: Malla,
  cupula: Cupula,
  base: number,
  { colores }: Estilo,
  proyeccion: Proyeccion,
): void {
  const { centro, radio, arranque } = cupula;
  const { x, z } = proyeccion.aMetros(centro);
  const curva = Array.from({ length: 9 }, (_, i) => {
    const angulo = (i / 9) * (Math.PI / 2);
    return [Math.cos(angulo) * radio, arranque + Math.sin(angulo) * radio * CURVA_CUPULA] as const;
  });
  const tope = arranque + radio * CURVA_CUPULA;
  malla.revolucion(
    [x, 0, z],
    [
      [radio * 0.95, base],
      [radio * 0.95, arranque - 0.4],
      [radio * 1.08, arranque - 0.4],
      [radio * 1.08, arranque],
      ...curva,
      [radio * 0.16, tope],
      [radio * 0.16, tope + radio * 0.3],
      [0.05, tope + radio * 0.55],
      [0, topeCupula(cupula)],
    ],
    28,
    colores.muro,
  );
}
