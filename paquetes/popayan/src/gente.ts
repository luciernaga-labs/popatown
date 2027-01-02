import { crearProyeccion, type Gente, type Via } from '@popatown/core';
import { bailes, publicoDeBailes } from './bailes.ts';
import { descansan } from './descansan.ts';
import { genteDeLaPlaza } from './objetos/plaza-de-la-biblioteca.ts';
import { ORIGEN } from './origen.ts';
import { ambulantes, compras, puestos } from './puestos.ts';
import { senderosDelHumilladero } from './suelo/humilladero.ts';
import { vestuario } from './vestuario.ts';

/** Todos los personajes comparten tonos: ninguno queda asociado a un solo grupo. */
const piel = [0xf0c9a4, 0xd9a47a, 0xb97f56, 0x8f5a3a, 0x5f3b28];
const pelo = [0x17120f, 0x2b1d15, 0x4a3324];
const canas = [0x8d8a86, 0xc9c6c1, 0x2b1d15];
const jean = [0x3e5f8a, 0x6f8fb3, 0x2b3442, 0x55585e, 0x23272e, 0x8e8468];
const gorras = [0xcdbb98, 0x25272b, 0xb8323a, 0x35557f, 0xd68a9b, 0xf0efea, 0x5d6b4c];
/** Una gorra blanca sobre canas parece un gorro de baño. */
const gorrasOscuras = [0x25272b, 0x8a3a42, 0x35557f, 0x5d6b4c];
const morrales = [0x25272b, 0x35557f, 0x8a3a42, 0x6b7a5c, 0x5a5f68];
const delantales = [0xf0efea, 0x35557f, 0x9c2f3a, 0xe6d9b8];
/** Los tenis blancos o de color llevan suela blanca; los oscuros, suela oscura. */
const tenis = [0xe9e6df, 0x2a2725, 0xb9bcc2, 0x9c3a42, 0x3f5f8c, 0x2a2725];
const zapatos = [0x2a2725, 0x4a3022, 0x5f4632];
const medias = [0xf0efea, 0x2b2d33, 0xf0efea, 0x9aa0a6];
const deMujer = ['largo', 'medio', 'cola', 'largo', 'crespo', 'mono', 'medio', 'cola'] as const;
const deHombre = ['corto', 'copete', 'corto', 'crespo', 'copete'] as const;
const deMayor = ['corto', 'calvo', 'corto', 'calvo'] as const;
const informal = ['camiseta', 'chaqueta', 'camiseta', 'rayas', 'saco', 'camisa'] as const;
const bolsos = [0x3a2c24, 0x7a5638, 0x25272b, 0xa8483f, 0xcdbb98];

/**
 * Transeúntes con ropa común, como la que se vio en el parque el 29 de diciembre de 2026, hacia las
 * 4 p. m., y en fotos de 2016 a 2025. Nadie copia a una persona real. Entre semana el parque siempre
 * está así de lleno (Alejandro, 29-12-2026). Las proporciones, las alturas y los tonos son estimados.
 */
const enElParque: Gente = {
  propio: vestuario,
  personajes: {
    'mujer-jean': {
      altura: 1.6,
      peinados: deMujer,
      ropa: informal,
      zapatos: tenis,
      medias,
      gafas: 0.18,
      curvas: 0.8,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xe07a86, 0x3f9aa0, 0xe3d36b, 0x4a4d54, 0x23252a, 0xa884b8, 0xb8323a],
        abajo: jean,
      },
      gorra: { parte: 0.12, colores: gorras },
      morral: { parte: 0.15, colores: morrales },
      bolso: { parte: 0.4, colores: bolsos },
      pantaloneta: 0.12,
      peso: 3.5,
    },
    'hombre-jean': {
      altura: 1.71,
      peinados: deHombre,
      ropa: ['camiseta', 'camisa', 'rayas', 'saco', 'chaqueta', 'camisa'],
      zapatos: tenis,
      medias,
      gafas: 0.16,
      bigote: 0.12,
      barba: 0.2,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0x5b7aa6, 0xb8323a, 0x7d9170, 0x4a4d54, 0x23252a, 0xd9a13b, 0xa9b8c4],
        abajo: jean,
      },
      gorra: { parte: 0.42, colores: gorras },
      morral: { parte: 0.18, colores: morrales },
      bolso: { parte: 0.12, colores: bolsos },
      pantaloneta: 0.28,
      peso: 3.5,
    },
    'mujer-falda': {
      altura: 1.59,
      peinados: deMujer,
      ropa: ['camisa', 'camiseta', 'camiseta'],
      zapatos,
      gafas: 0.2,
      curvas: 0.8,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xb06a8c, 0x5b7aa6, 0x23252a, 0xe0a24a],
        abajo: [0x4a4d54, 0x8a5a50, 0x6b7a8c, 0x3e5f8a, 0x2f5d57],
      },
      bolso: { parte: 0.45, colores: bolsos },
      falda: true,
      peso: 1.2,
    },
    estudiante: {
      altura: 1.64,
      peinados: ['corto', 'cola', 'largo', 'crespo', 'corto', 'medio'],
      ropa: ['camiseta', 'saco', 'rayas', 'chaqueta'],
      zapatos: tenis,
      medias,
      gafas: 0.22,
      curvas: 0.3,
      colores: {
        piel,
        pelo,
        arriba: [0x9aa0a6, 0x5b7aa6, 0xb8323a, 0x3f9aa0, 0xf0efea, 0x5d6b4c, 0x23252a],
        abajo: jean,
      },
      gorra: { parte: 0.3, colores: gorras },
      morral: { parte: 0.55, colores: morrales },
      pantaloneta: 0.2,
      peso: 2,
    },
    mayor: {
      altura: 1.62,
      peinados: deMayor,
      ropa: ['camisa', 'camisa', 'camiseta', 'saco'],
      zapatos,
      gafas: 0.5,
      bigote: 0.4,
      encorvado: 0.7,
      colores: {
        piel,
        pelo: canas,
        arriba: [0xf0efea, 0xa9b8c4, 0xb3a387, 0x7d9170, 0x8a5a50],
        abajo: [0x4a4038, 0x6b6458, 0x8a7b62, 0x3a3f49],
      },
      gorra: { parte: 0.4, colores: gorrasOscuras },
      peso: 1.5,
    },
    'mayor-sombrero': {
      altura: 1.64,
      peinados: deMayor,
      ropa: ['camisa'],
      zapatos,
      gafas: 0.3,
      bigote: 0.5,
      encorvado: 0.6,
      sombrero: 0xd8c79a,
      colores: {
        piel,
        pelo: canas,
        arriba: [0xf0efea, 0xa9b8c4, 0xc7b58f],
        abajo: [0x4a4038, 0x6b6458, 0x3a3f49],
      },
      peso: 0.4,
    },
    // Mujeres mayores, y estudiantes con un uniforme cualquiera: no es el de ningún colegio.
    'mujer-mayor': {
      altura: 1.55,
      peinados: ['mono', 'medio', 'corto', 'mono'],
      ropa: ['saco', 'camisa', 'camiseta'],
      zapatos,
      gafas: 0.5,
      curvas: 0.4,
      encorvado: 0.7,
      falda: true,
      colores: {
        piel,
        pelo: canas,
        arriba: [0xb06a8c, 0xa9b8c4, 0x7d9170, 0xf0efea, 0x8a5a50],
        abajo: [0x4a4d54, 0x5b4a5e, 0x3a3f49, 0x6b6458],
      },
      bolso: { parte: 0.5, colores: bolsos },
      peso: 0.9,
    },
    colegiala: {
      altura: 1.53,
      peinados: ['trenzas', 'cola', 'largo', 'cola'],
      ropa: ['camisa', 'saco', 'camisa'],
      zapatos: [0x2a2725],
      medias: [0xf0efea],
      gafas: 0.12,
      curvas: 0.2,
      falda: true,
      colores: { piel, pelo, arriba: [0xf0efea, 0x2f4364, 0xe4e8ee], abajo: [0x2f4364, 0x35425c] },
      morral: { parte: 0.9, colores: morrales },
      peso: 0.4,
    },
    colegial: {
      altura: 1.57,
      peinados: deHombre,
      ropa: ['camisa', 'saco', 'camisa'],
      zapatos: [0x2a2725],
      gafas: 0.12,
      colores: { piel, pelo, arriba: [0xf0efea, 0x2f4364, 0xe4e8ee], abajo: [0x2f4364, 0x35425c] },
      morral: { parte: 0.9, colores: morrales },
      peso: 0.4,
    },
    // Quienes siguen solo salen en su puesto, o a la hora que diga `mezcla.ts`. Los niños siempre van junto a un
    // adulto. La gente de oficina no lleva el uniforme de nadie.
    oficinista: {
      altura: 1.7,
      peinados: deHombre,
      ropa: ['camisa', 'camisa', 'chaqueta'],
      zapatos,
      gafas: 0.3,
      bigote: 0.15,
      barba: 0.15,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xa9b8c4, 0x5b7aa6, 0xe4e8ee, 0x4a4d54],
        abajo: [0x23272e, 0x2b3442, 0x4a4038, 0x55585e],
      },
      morral: { parte: 0.2, colores: [0x25272b, 0x5a5f68] },
      bolso: { parte: 0.25, colores: [0x3a2c24, 0x25272b] },
      peso: 0,
    },
    'mujer-oficinista': {
      altura: 1.6,
      peinados: ['medio', 'mono', 'cola', 'largo'],
      ropa: ['camisa', 'saco', 'camisa'],
      zapatos,
      gafas: 0.3,
      curvas: 0.8,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xb06a8c, 0xa9b8c4, 0x23252a, 0x8a5a50],
        abajo: [0x23272e, 0x2b3442, 0x4a4d54],
      },
      bolso: { parte: 0.7, colores: bolsos },
      peso: 0,
    },
    nino: {
      altura: 1.17,
      peinados: deHombre,
      ropa: ['camiseta', 'rayas', 'saco'],
      zapatos: tenis,
      medias,
      gafas: 0.08,
      colores: {
        piel,
        pelo,
        arriba: [0x3f9aa0, 0xe3d36b, 0xb8323a, 0x5b7aa6, 0xf0efea],
        abajo: jean,
      },
      gorra: { parte: 0.25, colores: gorras },
      pantaloneta: 0.4,
      peso: 0,
    },
    nina: {
      altura: 1.14,
      peinados: ['trenzas', 'cola', 'largo', 'crespo'],
      ropa: ['camiseta', 'rayas', 'saco'],
      zapatos: tenis,
      medias,
      gafas: 0.08,
      colores: {
        piel,
        pelo,
        arriba: [0xe07a86, 0xa884b8, 0xe3d36b, 0x3f9aa0, 0xf0efea],
        abajo: jean,
      },
      pantaloneta: 0.3,
      peso: 0,
    },
    // Quienes ensayan en la plazoleta de la biblioteca, con ropa cómoda.
    bailarina: {
      altura: 1.59,
      peinados: ['cola', 'mono', 'largo', 'crespo', 'cola'],
      ropa: ['camiseta', 'camiseta', 'rayas'],
      zapatos: tenis,
      medias,
      curvas: 0.7,
      colores: {
        piel,
        pelo,
        arriba: [0x23252a, 0xf0efea, 0xa884b8, 0xe07a86, 0x9aa0a6, 0xd9a13b],
        abajo: [0x23272e, 0x55585e, 0x2b3442, 0x8e8468],
      },
      gorra: { parte: 0.2, colores: gorras },
      pantaloneta: 0.25,
      peso: 0,
    },
    bailarin: {
      altura: 1.7,
      peinados: deHombre,
      ropa: ['camiseta', 'rayas', 'saco'],
      zapatos: tenis,
      medias,
      barba: 0.15,
      colores: {
        piel,
        pelo,
        arriba: [0x23252a, 0xf0efea, 0xb8323a, 0x5b7aa6, 0x5d6b4c, 0x9aa0a6],
        abajo: [0x23272e, 0x55585e, 0x2b3442, 0x8e8468],
      },
      gorra: { parte: 0.5, colores: gorras },
      pantaloneta: 0.35,
      peso: 0,
    },
    raspadero: {
      altura: 1.69,
      ropa: ['camisa'],
      zapatos,
      bigote: 0.6,
      colores: { piel, pelo, arriba: [0xb06a8c, 0x7d9170], abajo: [0x4a4038, 0x6b6458] },
      gorra: { parte: 1, colores: gorrasOscuras },
      delantal: { parte: 1, colores: delantales },
      peso: 0,
    },
    lustrabotas: {
      altura: 1.66,
      ropa: ['camisa'],
      zapatos,
      bigote: 0.4,
      colores: { piel, pelo, arriba: [0x5b7aa6, 0x7d9170], abajo: [0x2b3442, 0x4a4038] },
      peso: 0,
    },
    'vendedora-de-maiz': {
      altura: 1.57,
      peinados: ['cola'],
      ropa: ['saco'],
      zapatos,
      curvas: 0.6,
      sombrero: 0xd8c79a,
      colores: { piel, pelo, arriba: [0xe07a86, 0x3f9aa0], abajo: [0x4a4d54, 0x2b3442] },
      peso: 0,
    },
    vendedor: {
      altura: 1.68,
      peinados: deHombre,
      ropa: ['camisa', 'camiseta', 'camisa', 'rayas'],
      zapatos,
      gafas: 0.15,
      bigote: 0.3,
      barba: 0.12,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0x5b7aa6, 0x7d9170, 0xb3a387, 0x8a5a50, 0x9aa0a6, 0xd9a13b, 0x3f9aa0],
        abajo: [0x2b3442, 0x4a4038, 0x23272e, 0x3e5f8a],
      },
      gorra: { parte: 1, colores: gorras },
      delantal: { parte: 0.45, colores: delantales },
      peso: 0,
    },
    'vendedora-de-chuzos': {
      altura: 1.6,
      peinados: ['cola'],
      zapatos,
      curvas: 0.6,
      colores: { piel, pelo, arriba: [0x4f6f8f, 0x8a5a50], abajo: [0x2b3442, 0x4a4d54] },
      gorra: { parte: 1, colores: [0x7a2f38, 0x2f5a4a] },
      delantal: { parte: 1, colores: [0xefe9da] },
      peso: 0,
    },
    vendedora: {
      altura: 1.57,
      peinados: ['cola', 'medio', 'cola', 'largo'],
      ropa: ['camiseta', 'camisa', 'saco', 'camiseta'],
      zapatos: tenis,
      gafas: 0.15,
      curvas: 0.6,
      colores: {
        piel,
        pelo,
        arriba: [
          0xe07a86, 0x4a4d54, 0xe0a24a, 0x7d9170, 0x3f9aa0, 0xa884b8, 0xf0efea, 0xb06a8c, 0x8a5a50,
        ],
        abajo: [0x2b3442, 0x3e5f8a, 0x4a4d54, 0x23272e],
      },
      gorra: { parte: 1, colores: gorras },
      delantal: { parte: 0.7, colores: delantales },
      peso: 0,
    },
  },
  densidad: 4.7,
  alcance: 75,
  semilla: 15,
  puestos: [...puestos, ...descansan, ...publicoDeBailes, ...genteDeLaPlaza],
  ambulantes,
  ventas: compras,
  bailes,
  ocupacion: 0.3,
};

const { aMetros } = crearProyeccion(ORIGEN);

/** La del parque, y además gente por los andenes de todas esas vías: siempre hay alguien cerca. */
export function poblarCalles(vias: readonly Via[]): Gente {
  // Las que rodean o cruzan el parque ya tienen a los suyos.
  const queSalen = vias.filter(({ trazado }) =>
    trazado.map(aMetros).some(({ x, z }) => Math.hypot(x, z) > enElParque.alcance),
  );
  return {
    ...enElParque,
    andenes: {
      vias: queSalen.map(({ id }) => id),
      senderos: senderosDelHumilladero,
      // Estimado: menos que en el parque, y cada vez menos hacia las afueras.
      densidad: 4,
      alcance: 1500,
    },
  };
}
