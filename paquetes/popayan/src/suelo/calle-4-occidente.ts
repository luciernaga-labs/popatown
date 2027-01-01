import { crearProyeccion, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { BALDOSA, BORDILLO, circulo, cuadro, embaldosar, pieza } from './baldosas.ts';
import { palabra } from './letras.ts';
import {
  AL_BORDILLO,
  alLado,
  atravesada,
  calleDe,
  type EnLaCalle,
  flecha,
  franja,
  gastada,
  RAYA_DE_PARE,
  recorrer,
  recuadro,
  zigzag,
} from './pintura.ts';

// La calle 4, de la carrera 9 a la 11: el andén del norte y lo que está pintado en la calzada, como en un video propio
// del 31-dic-2026. Las medidas salen de contar baldosas de 40 cm; dónde va cada cosa a lo largo de la cuadra se estimó
// por el paso de quien graba. El andén del sur solo se cambia entre las carreras 9 y 10, donde unas fotos de Mapillary
// de octubre de 2021 muestran el mismo piso; de la 10 a la 11 no se le ve y queda como estaba.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const DE_LA_9_A_LA_10 = 'via-172705870/2';
const DE_LA_10_A_LA_11 = 'via-172705870/3';
const CARRERA_10 = 'via-39558970/3';

/**
 * Metros que se corre al sur la calzada de la segunda cuadra: junto al hotel, al andén del video le quedaban 65 cm. Se
 * va corriendo desde el cruce, en esos metros, para que el bordillo no dé un salto.
 */
const CORRE = { metros: 0.5, desde: 22 };

/** Las puntas no se mueven: son las de los cruces. Va después de enderezar las calles. */
export function correrLaCalle4(via: Via): Via {
  if (via.id !== DE_LA_10_A_LA_11) return via;
  const [primero, a, b, ultimo] = via.trazado;
  if (!primero || !a || !b || !ultimo) throw new Error(`${via.id} cambió de trazado`);
  const recta = recorrer([a, b].map(aMetros));
  const corridos = [CORRE.desde, recta.largo].map((avance) => recta.en([avance, -CORRE.metros]));
  return { ...via, trazado: [primero, ...corridos.map(aCoordenada), ultimo] };
}

const cuadrasDe = (vias: readonly Via[]) => ({
  una: calleDe(vias, DE_LA_9_A_LA_10),
  otra: calleDe(vias, DE_LA_10_A_LA_11),
});

/** La orilla norte de las dos cuadras, a esos metros del bordillo: hacia el andén si son positivos. */
function orilla(vias: readonly Via[], alAnden: number): Punto[] {
  const { una, otra } = cuadrasDe(vias);
  const [enUna, enOtra] = [una.ancho / 2 + alAnden, otra.ancho / 2 + alAnden];
  return [
    ...alLado(una, enUna, [0, una.largo - 0.1]),
    ...otra.quiebres.map((avance) => otra.en([avance, enOtra])),
  ];
}

/** Junto a la iglesia la franja se ensancha, y ahí mismo el bordillo está pintado de amarillo. */
const ANCHA = [62, 77.2] as const;

export function andenDeLaCalle4(vias: readonly Via[]): Suelo[] {
  return [...andenDelNorte(vias), ...andenDelSur(vias)];
}

function andenDelNorte(vias: readonly Via[]): Suelo[] {
  const eje = orilla(vias, BORDILLO);
  const { anden, pano, bordillo } = embaldosar(eje, 1);
  const alCruce = cuadrasDe(vias).una.largo;
  const fin = anden.largo;
  /**
   * Los cuadros de botones que avisan un cruce, de lado a lado: el de la carrera 9 y los dos de la cebra.
   */
  const avisos = [6, alCruce - 8, alCruce - 4.4].map((en, i) =>
    pano('botones', { id: `aviso-${i + 1}`, largo: [en, en + BALDOSA * 2], baldosas: [0, 4] }),
  );
  return [
    // Se pasa hasta debajo de los muros. La plazoleta y el antejardín del convento van encima.
    pano('lisa', { id: 'gris', largo: [0, fin], baldosas: [-0.5, 16] }),
    pano('surcos', { id: 'guia-1', largo: [0, ANCHA[0]], baldosas: [1, 2] }),
    pano('surcos', { id: 'guia-2', largo: [ANCHA[1], fin], baldosas: [1, 2] }),
    pano('surcos', { id: 'guia-ancha', largo: ANCHA, baldosas: [2, 3] }),
    ...avisos,
    pano('ondas', { id: 'ondas', largo: ANCHA, baldosas: [0, 2] }),
    ...tapas(anden.en, alCruce),
    bordillo('calle-4', 'amarillo', ANCHA),
    // Junto a la cebra, hasta pasar la tapa redonda.
    bordillo('calle-4', 'blanco', [alCruce - 12, alCruce - 4]),
  ];
}

/**
 * Metros desde la carrera 9 entre los que va lo del sur. Antes de la carrera 10 el andén del juego se angosta y la guía
 * ya no cabe entre el bordillo y las casas.
 */
const AL_SUR = { desde: 6.5, sinGuia: 84, hasta: 97 } as const;

function andenDelSur(vias: readonly Via[]): Suelo[] {
  const { una } = cuadrasDe(vias);
  const alAnden = -una.ancho / 2 - BORDILLO;
  const { pano } = embaldosar(alLado(una, alAnden), -1);
  const { desde, sinGuia, hasta } = AL_SUR;
  return [
    pano('lisa', { id: 'gris-sur', largo: [desde, hasta], baldosas: [-0.5, 10] }),
    pano('surcos', { id: 'guia-sur', largo: [desde, sinGuia], baldosas: [1, 2] }),
  ];
}

const CONCRETO = 0x9d9b93;
const HIERRO = 0x55534f;

/** La redonda, en su cuadro de concreto, y la rectangular, contra el muro de la iglesia. */
function tapas(en: (donde: EnLaCalle) => Punto, alCruce: number): Suelo[] {
  const redonda: EnLaCalle = [alCruce - 10.6, 0.65];
  const rectangular = alCruce - 17;
  return [
    pieza('tapa-calle-4-cuadro', en, cuadro(redonda[0] - 0.5, 0, 1, 1.3), CONCRETO),
    pieza('tapa-calle-4-redonda', en, circulo(redonda, 0.32), HIERRO),
    pieza('tapa-calle-4-marco', en, cuadro(rectangular, 0.8, 1.4, 0.95), CONCRETO),
    pieza('tapa-calle-4-rectangular', en, cuadro(rectangular + 0.1, 0.9, 1.2, 0.75), 0x6b6963),
  ];
}

/** «SOLO BUS», junto a la iglesia. En el video se leen a medias; la misma señal se ve entera una cuadra antes. */
const RENGLON = { lado: 0.85, alto: 1.8, ancho: 0.3, entre: 0.12 } as const;

/** Lo que se ve en el video y no se pinta: las rayas cortas entre carriles, porque aquí la calzada es de un solo carro. */
export function senalesDeLaCalle4(vias: readonly Via[]): Suelo[] {
  const { una, otra } = cuadrasDe(vias);
  const carrera10 = calleDe(vias, CARRERA_10);
  const enElCruce = una.en([una.largo, 0]);
  const antes = una.en([una.largo - 1, 0]);
  const cebras = [
    { id: 'oriente', linea: atravesada(una, una.largo - 5.4) },
    { id: 'occidente', linea: atravesada(otra, 6.4) },
    { id: 'sur', linea: atravesada(carrera10, carrera10.largo - 6) },
  ];
  const alPare = atravesada(una, una.largo - 7.6);
  const linea = orilla(vias, -AL_BORDILLO);
  const alSur = AL_BORDILLO - una.ancho / 2;
  const lineaSur = alLado(una, alSur, [AL_SUR.desde, una.largo - 9]);
  return [
    ...franja('orilla-calle-4', [recorrer(linea).en([4, 0]), ...linea.slice(1)], 0.12, {
      dibujo: gastada('pintura-blanca', linea),
    }),
    ...franja('orilla-sur-calle-4', lineaSur, 0.12, {
      dibujo: gastada('pintura-blanca', lineaSur),
    }),
    ...recuadro(
      'recuadro-calle-4-carrera-10',
      enElCruce,
      { x: enElCruce.x - antes.x, z: enElCruce.z - antes.z },
      [2.7, 1.6],
    ),
    ...cebras.flatMap(({ id, linea }) =>
      franja(`cebra-calle-4-carrera-10-${id}`, linea, 2.2, { dibujo: gastada('cebra', linea) }),
    ),
    ...franja('pare-calle-4', alPare, RAYA_DE_PARE, { dibujo: gastada('pintura-blanca', alPare) }),
    ...flecha('flecha-calle-4-carrera-10', una, { punta: una.largo - 10, lado: 0.2, largo: 6 }),
    // El borde donde empiezan los parqueados, junto a la iglesia.
    ...zigzag('zigzag-calle-4', una.en, {
      ...{ desde: 75.5, paso: 2.1, dientes: 3 },
      ...{ afuera: 1.55, adentro: -0.2 },
    }),
    ...palabra('solo-calle-4', una, { letras: ['S', 'O', 'L', 'O'], avance: 76.6, ...RENGLON }),
    ...palabra('bus-calle-4', una, { letras: ['B', 'U', 'S'], avance: 79.8, ...RENGLON }),
  ];
}
