import { type Ciudad, crearProyeccion, type Edificio, type Punto, type Via } from '@popatown/core';
import datos from '../datos/occidente.json' with { type: 'json' };
import { viasDelNorte } from './norte.ts';
import { ORIGEN } from './origen.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias, suelos } = datos as unknown as Required<
  Pick<Ciudad, 'edificios' | 'vias' | 'suelos'>
>;

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** Las que ya habían bajado con el barrio Bolívar: la calle 1, la glorieta y lo que llega a ella. */
const DE_LA_CALLE_1 = new Set([
  'via-238675935',
  'via-238677951',
  'via-238678497',
  'via-556832994',
  'via-556832995',
  'via-634794692',
]);

/** Quedan a más de media cuadra del recorrido y no llevan a él. */
const LEJOS = new Set(['via-66334252', 'via-95911395', 'via-39649686', 'via-1010950853']);

/** Entradas a predios, como la bomba de gasolina: quedan bajo sus techos o entre sus muros. Solo se ve la del parqueadero. */
const ANCHO_DE_ENTRADA = 4;
const DEL_PARQUEADERO = new Set(['via-914899514', 'via-1011617409']);
const seVe = ({ id, ancho }: Via) =>
  !LEJOS.has(id) && (ancho > ANCHO_DE_ENTRADA || DEL_PARQUEADERO.has(id));

/** Metros desde el parque. OpenStreetMap trae las vías enteras, y algunas siguen más de un kilómetro. */
const HASTA = { occidente: -760, norte: -640, sur: 240 };
const adentro = ({ x, z }: Punto) => x >= HASTA.occidente && z >= HASTA.norte && z <= HASTA.sur;

/** Lo que queda de una vía antes de salirse. Ninguna sale y vuelve a entrar. */
function hastaElBorde(via: Via): Via[] {
  const puntos = via.trazado.map(aMetros);
  if (puntos.every(adentro)) return [via];
  const trazado = puntos.flatMap((punto, i) => {
    if (adentro(punto)) return [via.trazado[i] ?? aCoordenada(punto)];
    return [puntos[i - 1], puntos[i + 1]].flatMap((vecino) =>
      vecino && adentro(vecino) ? [aCoordenada(enElBorde(vecino, punto))] : [],
    );
  });
  return trazado.length > 1 ? [{ ...via, trazado }] : [];
}

function enElBorde(dentro: Punto, fuera: Punto): Punto {
  const partes = [
    (HASTA.occidente - dentro.x) / (fuera.x - dentro.x),
    (HASTA.norte - dentro.z) / (fuera.z - dentro.z),
    (HASTA.sur - dentro.z) / (fuera.z - dentro.z),
  ].filter((parte) => parte > 0 && parte < 1);
  const parte = Math.min(...partes);
  return {
    x: dentro.x + (fuera.x - dentro.x) * parte,
    z: dentro.z + (fuera.z - dentro.z) * parte,
  };
}

/** Donde la carrera 6 sale de la glorieta. */
const ESQUINA_DE_LA_GLORIETA = 'via-238675935';

/** Una glorieta da la vuelta completa: si no empieza en un cruce, al enderezar las calles se le hace un diente. */
function desdeUnaEsquina(via: Via): Via {
  const [primero, ...resto] = via.trazado;
  if (String(primero) !== String(resto.at(-1))) return via;
  const esquina = viasDelNorte.find(({ id }) => id === ESQUINA_DE_LA_GLORIETA)?.trazado[0];
  const desde = resto.findIndex((punto) => String(punto) === String(esquina));
  const vuelta = [...resto.slice(desde), ...resto.slice(0, desde + 1)];
  return desde < 0 ? via : { ...via, trazado: vuelta };
}

/**
 * La esquina de la calle 4 con la carrera 11: en el mapa sus dos alas se separan con una ranura de medio metro al
 * fondo, y por ahí el muro asomaba sobre el techo. Los dos puntos del fondo quedan en uno.
 */
const SIN_RANURA = { id: 'edificio-754705556', fondo: 6 };
const cerrarRanura = (edificio: Edificio): Edificio =>
  edificio.id === SIN_RANURA.id
    ? { ...edificio, contorno: edificio.contorno.filter((_, i) => i !== SIN_RANURA.fondo) }
    : edificio;

/**
 * La calle 1 Bis, junto a la estación de gasolina, trae dos puntos seguidos en su curva. Tan cerca, los carros los
 * tomarían por la boca de un cruce y se saldrían de la calle: queda sin el primero.
 */
const CURVA_CON_DOS_PUNTOS = { id: 'via-172717184', sobra: 1 };
const sinPuntoDeMas = (via: Via): Via =>
  via.id === CURVA_CON_DOS_PUNTOS.id
    ? { ...via, trazado: via.trazado.filter((_, i) => i !== CURVA_CON_DOS_PUNTOS.sobra) }
    : via;

/** La calle 6 hasta la carrera 11, y de ahí por la calle 1 hasta la Lotería del Cauca. */
export const occidente = {
  edificios: edificios.map(cerrarRanura),
  vias: [...vias.filter(seVe), ...viasDelNorte.filter(({ id }) => DE_LA_CALLE_1.has(id))]
    .map(sinPuntoDeMas)
    .map(desdeUnaEsquina)
    .flatMap(hastaElBorde),
  suelos,
};

/**
 * La Casa de la Moneda ya no existe: OpenStreetMap conserva su contorno, pero en una foto de 2022 solo se ve un muro
 * blanco alrededor del lote. El muro está en `suelo/occidente.ts`.
 */
const YA_NO_ESTAN = new Set(['edificio-556809931']);
export const enPie = (casas: readonly Edificio[]): Edificio[] =>
  casas.filter(({ id }) => !YA_NO_ESTAN.has(id));
