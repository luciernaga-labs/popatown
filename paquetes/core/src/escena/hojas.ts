import {
  ClampToEdgeWrapping,
  Color,
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGFormat,
} from 'three';
import type { Hoja } from '../ciudad/contrato.ts';
import { NEUTRO_DE_HOJA, PUNTOS_DE_HOJA, pintarHoja } from '../edificio/hojas.ts';

/** Casi siempre se camina pegado al muro: sin esto, las hojas vistas de lado se borran. */
const LECTURAS_DE_LADO = 4;

/** Los dibujos de puertas y ventanas, uno por capa. */
export interface HojasPintadas {
  readonly uniformes: {
    readonly hojas: { readonly value: DataArrayTexture };
    readonly otros: { readonly value: readonly Color[] };
    readonly reflejos: { readonly value: readonly number[] };
  };
  /** Pinta lo que falte. Entre una y otra llama a `ceder`. La segunda vez no hace nada. */
  pintar(ceder: () => Promise<void>): Promise<void>;
}

export function crearHojas(modelos: readonly Hoja[]): HojasPintadas {
  const { ancho, alto } = PUNTOS_DE_HOJA;
  const datos = new Uint8Array(ancho * alto * 2 * modelos.length);
  const textura = new DataArrayTexture(datos, ancho, alto, modelos.length);
  textura.format = RGFormat;
  textura.wrapS = textura.wrapT = ClampToEdgeWrapping;
  textura.magFilter = LinearFilter;
  // Sin las versiones pequeñas, las líneas titilarían de lejos.
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = LECTURAS_DE_LADO;
  const faltan = [...modelos.entries()];
  return {
    uniformes: {
      hojas: { value: textura },
      otros: { value: modelos.map(({ otro }) => new Color(otro)) },
      reflejos: { value: modelos.map(({ refleja = 0 }) => refleja) },
    },
    async pintar(ceder) {
      if (faltan.length === 0) return;
      for (const [capa, modelo] of faltan.splice(0)) {
        datos.set(pintarHoja(modelo), capa * ancho * alto * 2);
        await ceder();
      }
      textura.needsUpdate = true;
    },
  };
}

export const declararHojas = ({ uniformes }: HojasPintadas) => `
  uniform highp sampler2DArray hojas;
  uniform vec3 otros[${uniformes.otros.value.length}];
  uniform float reflejos[${uniformes.otros.value.length}];`;

/**
 * Solo lee la textura donde hay hoja: los muros, que llenan la pantalla, no la pagan. Por eso lleva las derivadas
 * sacadas antes de preguntar; adentro no estarían definidas.
 */
export const LEER_HOJA = `
  vec2 alLado = dFdx(vMuro.xy);
  vec2 haciaArriba = dFdy(vMuro.xy);
  if (vMuro.z < -1.5) {
    int cual = int(-vMuro.z - 1.5);
    vec2 punto = textureGrad(hojas, vec3(vMuro.xy, float(cual)), alLado, haciaArriba).rg;
    diffuseColor.rgb = mix(diffuseColor.rgb * punto.r * ${(255 / NEUTRO_DE_HOJA).toFixed(4)}, otros[cual], punto.g);
    brilla = punto.g * reflejos[cual];
  }`;
