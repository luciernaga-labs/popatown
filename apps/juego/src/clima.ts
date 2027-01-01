import { campo, numero } from '../servidor/campo.ts';
import { type Clima, type Fuente, vigente } from '../servidor/clima.ts';
import { SECO } from './tiempo.ts';

interface Credito {
  readonly texto: string;
  readonly enlace: string;
  readonly aviso: string;
}

/** Open-Meteo exige su nombre y el enlace junto a lo que se ve. Al otro se le agradece igual. */
export const CREDITOS_DEL_CLIMA: Readonly<Record<Fuente, Credito>> = {
  aeropuerto: {
    texto: 'Clima: aeropuerto',
    enlace: 'https://aviationweather.gov/',
    aviso:
      'Clima de día: reporte del aeropuerto de Popayán, publicado por el Aviation Weather Center de Estados Unidos.',
  },
  'open-meteo': {
    texto: 'Clima: Open-Meteo',
    enlace: 'https://open-meteo.com/',
    aviso:
      'Clima de noche: Open-Meteo.com, con licencia CC BY 4.0. Sus datos se simplifican para mostrarlos aquí.',
  },
};

const SIN_DATO: Clima = { ...SECO, de: 'nadie', hora: '' };
/** Milisegundos entre una pregunta y otra. */
const CADA_CUANTO = 15 * 60_000;
/** Milisegundos entre una mirada al reloj y otra. */
const MIRAR = 60_000;
/** El servidor le espera tres segundos a cada fuente. */
const PACIENCIA = 10_000;

/** Solo acepta una respuesta completa. Sin el servidor, `/tiempo` puede traer una página o un error. */
export function leerClima(respuesta: unknown): Clima | undefined {
  const parte = (nombre: string) => {
    const valor = numero(campo(respuesta, nombre));
    return valor !== undefined && valor >= 0 && valor <= 1 ? valor : undefined;
  };
  const nublado = parte('nublado');
  const lluvia = parte('lluvia');
  const viento = parte('viento');
  const de = (['aeropuerto', 'open-meteo', 'nadie'] as const).find(
    (nombre) => nombre === campo(respuesta, 'de'),
  );
  const hora = campo(respuesta, 'hora');
  if (nublado === undefined || lluvia === undefined || viento === undefined) return undefined;
  if (!de || typeof hora !== 'string') return undefined;
  return { nublado, lluvia, viento, de, hora };
}

/** Pregunta ahora y cada quince minutos, solo con la pestaña a la vista. Si falla no avisa: sigue lo que había. */
export function seguirClima(alLlegar: (clima: Clima) => void): void {
  let pregunto = Number.NEGATIVE_INFINITY;
  let llego: number | undefined;

  const preguntar = async () => {
    if (document.hidden || Date.now() - pregunto < CADA_CUANTO) return;
    pregunto = Date.now();
    const clima = await pedir().catch(() => undefined);
    if (clima) {
      llego = Date.now();
      alLlegar(clima);
    } else if (llego !== undefined && !vigente(llego, Date.now())) {
      llego = undefined;
      alLlegar(SIN_DATO);
    }
  };
  setInterval(preguntar, MIRAR);
  document.addEventListener('visibilitychange', preguntar);
  void preguntar();
}

/** No manda nada de quien juega: ni galletas, ni de dónde viene, ni su idioma. */
async function pedir(): Promise<Clima | undefined> {
  const respuesta = await fetch('/tiempo', {
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Accept-Language': '*' },
    signal: AbortSignal.timeout(PACIENCIA),
  });
  return respuesta.ok ? leerClima(await respuesta.json()) : undefined;
}
