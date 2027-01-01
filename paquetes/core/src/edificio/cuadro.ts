import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { type Apoyos, subir } from './apoyo.ts';
import { type Gasto, medirGasto } from './desgaste.ts';
import { ponerEdificio } from './edificio.ts';
import { type HojaPuesta, marcarHojas } from './hojas.ts';
import { marcarVidrios } from './vidrios.ts';

/** La malla de un cuadro de la ciudad, que se llena de a un edificio. */
export interface Cuadro {
  readonly malla: Malla;
  /** Queda vacío si la ciudad no tiene desgaste. */
  readonly gasto: Gasto;
  /** Agrega un edificio, a su altura. */
  poner(edificio: Edificio): void;
}

/** De a uno, para que quien levante la ciudad pueda parar entre edificio y edificio. */
export function empezarCuadro(
  estilo: Estilo,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
  apoyos: Apoyos,
): Cuadro {
  const malla = new Malla();
  const gasto: Gasto = { largo: [], alto: [], parte: [] };
  const modelos = Object.keys(estilo.hojas ?? {});
  return {
    malla,
    gasto,
    poner(edificio) {
      const desde = malla.posiciones.length;
      const hojas: HojaPuesta[] = [];
      ponerEdificio(malla, edificio, estilo, proyeccion, hojas);
      const apoyo = apoyos(edificio.id);
      subir(malla, desde, apoyo);
      if (!estilo.desgaste) return;
      // Sobre una zona de altura fija, el piso es ella y no el terreno que tapa.
      const pisoEn = apoyo.pie === apoyo.base ? () => apoyo.base : terrenoEn;
      medirGasto(gasto, malla, edificio.fachada?.desgaste ?? 1, pisoEn);
      marcarVidrios(gasto.parte, malla, edificio.fachada?.vidrios ?? [], desde / 3);
      marcarHojas(gasto, malla, hojas, modelos, apoyo.base);
    },
  };
}
