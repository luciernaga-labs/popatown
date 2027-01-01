import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, GrupoDeAnimales, HorasDeAves, Pelaje } from '../ciudad/contrato.ts';
import { enHoras } from '../ciudad/horario.ts';
import { seLeViene } from '../gente/susto.ts';
import type { VehiculoCerca } from '../mapa/bulto.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { type Andanza, andar } from './andanza.ts';
import { ARRIBA, BAJADA, type Paloma, type Percha } from './paloma.ts';
import { bultosDe, despertar } from './perro.ts';
import { prisa } from './prisa.ts';

/** Lo único que se guarda de un grupo. Son solo datos, y con ellos se calcula dónde va cada uno. */
export interface EstadoAnimal {
  /** Segundos de su propio tiempo. El de un perro se detiene mientras espera que alguien pase. */
  readonly reloj: number;
  /** Qué tan rápido corre: en un perro, el reloj, de 0 a 1 y más si huye; en unas palomas, el vuelo, de -1 a 1. */
  readonly marcha: number;
  /** Segundos de vuelo: 0 es en el piso y `ARRIBA`, en la cornisa. */
  readonly vuelo: number;
  /** Segundos que faltan para volver. */
  readonly espera: number;
  /** Dónde estaba quien las espantó. */
  readonly desde?: Punto;
  /** Un perro que a esta hora está en su casa: ni se ve ni estorba. */
  readonly adentro?: true;
}

export type EstadoDeAnimales = Readonly<Record<string, EstadoAnimal>>;

/** Quien camina, donde quedó en este paso. */
export interface Visita {
  readonly ahora: Punto;
  readonly radio: number;
  /** Metros por segundo. Si va rápido, las aves se van desde más lejos. */
  readonly rapidez?: number;
  /** El carro o la moto que maneja, si va por el piso. Un perro se le quita. */
  readonly vehiculo?: VehiculoCerca | undefined;
  /** El perro que lo acompaña, si anda por el piso. Solo espanta a las palomas. */
  readonly companero?: Punto | undefined;
  /** Las que empiezan a sonar en este paso. Solo espantan a las palomas. */
  readonly campanas?: readonly { readonly punto: Punto; readonly espanta?: number }[];
  readonly segundos: number;
  /** El equipo pide menos movimiento: pasan de un sitio a otro sin volar ni caminar. */
  readonly quietos: boolean;
  /** De 0 a 24. */
  readonly hora: number;
  /** Si quien juega ve ese sitio: un perro no sale ni entra mientras lo miran. */
  readonly seVe?: ((punto: Punto, radio: number) => boolean) | undefined;
}

export interface Perro {
  readonly id: string;
  readonly andanza: Andanza;
  readonly nivel: number;
  readonly pelaje: number | Pelaje;
  readonly talla: number;
  /** Fuera de estas horas está adentro. */
  readonly horario?: HorasDeAves;
}

export interface Bandada {
  readonly id: string;
  readonly palomas: readonly (Paloma & { readonly color: number })[];
  /** Dónde comen. Si falta, no bajan de la cornisa. */
  readonly sitio?: { readonly centro: Punto; readonly radio: number };
  readonly seEspanta: boolean;
  /** Fuera de estas horas duermen en la cornisa. */
  readonly horario?: HorasDeAves;
}

export interface Animales {
  readonly bandadas: readonly Bandada[];
  readonly perros: readonly Perro[];
  readonly inicio: EstadoDeAnimales;
}

/** Metros por segundo, y segundos de cada turno. */
const PALOMA = { velocidad: 0.5, turno: 3.4, ciclo: [1, 1] } as const;
/** Sale cuatro veces y duerme algo más de un minuto. */
const PERRO = { velocidad: 0.8, turno: 9, ciclo: [12, 4] } as const;
/** Una vuelta corta cada tres minutos y medio. */
const TRANQUILO = { ...PERRO, ciclo: [24, 2] } as const;
/** Radianes entre una paloma y la siguiente: el ángulo con que crece un girasol las reparte parejo. */
const GIRASOL = Math.PI * (3 - Math.sqrt(5));

/** Metros del borde del grupo a los que se espantan. Quien corre alcanza a verlas salir sin tocarlas. */
const SUSTO = 3;
/** Metros que se suman, a lo sumo, si quien juega va rápido. Con más que `RECELO`, al frenar bajarían y volverían a subir. */
const DE_AFAN = 4;
/** Segundos en la cornisa. */
const ESPERA = { minima: 18, mas: 12 };
/** Metros que se suman cuando no están en el piso: al bajar necesitan tiempo para devolverse. */
const RECELO = 4;
/** Por segundo: cuánto cambia la marcha al devolverse. Cerca del piso, de una; en lo alto, con calma. */
const DEVOLVERSE = { bajo: 8, alto: 2 };
/** Segundos de vuelo hasta los que van bajo. */
const BAJO = 1.5;
/** Por segundo: cuánto cambia la marcha de un perro. */
const FRENAR = 3;
/** Cuántas veces más rápido va un perro que huye, y cuánto le cambia la marcha por segundo. */
const HUIR = 3;
const SALIR_HUYENDO = 12;
/** Un perro mira estos segundos adelante para no llegar hasta los pies de nadie. */
const PREVER = 0.6;
/** Metros que deja entre él y quien camina. */
const RESPETO = 0.15;

export function reunirAnimales(
  { animales = [] }: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  tactil: boolean,
): Animales {
  const perros = animales.flatMap((grupo) => (grupo.especie === 'perro' ? [grupo] : []));
  const bandadas = animales.flatMap((grupo) => (grupo.especie === 'palomas' ? [grupo] : []));
  return {
    perros: perros.map(({ id, en, radio, pelaje, tranquilo, giro, horario }): Perro => {
      const centro = proyeccion.aMetros(en);
      return {
        id,
        pelaje,
        talla: typeof pelaje === 'number' ? 1 : pelaje.talla,
        nivel: nivelEn(suelo, centro),
        ...(horario && { horario }),
        andanza: {
          ...{ id, centro, radio },
          ...(tranquilo ? TRANQUILO : PERRO),
          ...(giro !== undefined && { mira: (giro * Math.PI) / 180 }),
        },
      };
    }),
    bandadas: bandadas.map((grupo) => reunirBandada(grupo, suelo, proyeccion, tactil)),
    inicio: Object.fromEntries(
      [...perros, ...bandadas].map((grupo) => [
        grupo.id,
        { reloj: relojInicial(grupo), marcha: 0, vuelo: 0, espera: 0 },
      ]),
    ),
  };
}

/** El tranquilo ya está echado cuando alguien llega. */
const relojInicial = (grupo: GrupoDeAnimales) =>
  grupo.especie === 'perro' && grupo.tranquilo ? (TRANQUILO.ciclo[1] + 1) * TRANQUILO.turno : 0;

function reunirBandada(
  grupo: Extract<GrupoDeAnimales, { especie: 'palomas' }>,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  tactil: boolean,
): Bandada {
  const { id, colores, sitio, cornisa, horario } = grupo;
  const cantidad = tactil ? grupo.enCelular : grupo.cantidad;
  const centro = sitio && proyeccion.aMetros(sitio.en);
  const nivel = centro ? nivelEn(suelo, centro) : 0;
  const perchas = cornisa ? repartirPerchas(cornisa, cantidad, id, proyeccion) : [];
  const palomas = Array.from({ length: cantidad }, (_, i) => {
    const suyo = `${id}-${i}`;
    const percha = perchas[i];
    const azar = crearAzar(0, 'color', suyo);
    return {
      id: suyo,
      nivel,
      color: colores[Math.floor(azar() * colores.length)] ?? 0,
      ...(centro && sitio
        ? {
            comida: {
              centro,
              radio: sitio.radio,
              andanza: repartir(suyo, i, cantidad, centro, sitio.radio),
            },
          }
        : {}),
      ...(percha ? { percha } : {}),
    };
  });
  return {
    id,
    palomas,
    ...(centro && sitio ? { sitio: { centro, radio: sitio.radio } } : {}),
    seEspanta: Boolean(sitio && cornisa),
    ...(horario ? { horario } : {}),
  };
}

/** A cada una le toca su pedazo del círculo: así no se montan unas en otras. */
function repartir(id: string, i: number, cantidad: number, centro: Punto, radio: number): Andanza {
  const propio = radio / Math.sqrt(cantidad);
  const lejos = Math.sqrt((i + 0.5) / cantidad) * (radio - propio);
  const angulo = i * GIRASOL;
  return {
    id,
    centro: { x: centro.x + Math.cos(angulo) * lejos, z: centro.z + Math.sin(angulo) * lejos },
    radio: propio,
    ...PALOMA,
  };
}

function repartirPerchas(
  {
    desde,
    hasta,
    altura,
    giro,
  }: NonNullable<Extract<GrupoDeAnimales, { especie: 'palomas' }>['cornisa']>,
  cantidad: number,
  id: string,
  proyeccion: Proyeccion,
): Percha[] {
  const [a, b] = [proyeccion.aMetros(desde), proyeccion.aMetros(hasta)];
  const azar = crearAzar(0, 'cornisa', id);
  return Array.from({ length: cantidad }, () => {
    const corrida = 0.5 + (azar() - 0.5) * 0.5;
    return corrida;
  }).map((corrida, i) => {
    const parte = (i + corrida) / cantidad;
    return {
      x: a.x + (b.x - a.x) * parte,
      y: altura,
      z: a.z + (b.z - a.z) * parte,
      rumbo: (giro * Math.PI) / 180,
    };
  });
}

/** Un paso de todos. Nadie los empuja: las palomas se van antes y el perro espera. */
export function moverAnimales(
  { bandadas, perros }: Animales,
  estados: EstadoDeAnimales,
  visita: Visita,
): EstadoDeAnimales {
  const nuevos: Record<string, EstadoAnimal> = { ...estados };
  for (const bandada of bandadas) {
    const estado = estados[bandada.id];
    if (estado) nuevos[bandada.id] = moverBandada(bandada, estado, visita);
  }
  for (const perro of perros) {
    const estado = estados[perro.id];
    if (estado) nuevos[perro.id] = moverPerro(perro, estado, visita);
  }
  return nuevos;
}

function moverBandada(
  { id, sitio, seEspanta, horario }: Bandada,
  estado: EstadoAnimal,
  visita: Visita,
) {
  const { segundos, quietos, hora, companero, rapidez, campanas = [] } = visita;
  const reloj = estado.reloj + (quietos ? 0 : segundos);
  if (!sitio || !seEspanta) return { ...estado, reloj };
  const { centro, radio } = sitio;
  // Con menos movimiento cambian de sitio de golpe: si contara la prisa, parpadearían.
  const afan = quietos ? 0 : prisa(rapidez, DE_AFAN);
  const deQuien = Math.hypot(visita.ahora.x - centro.x, visita.ahora.z - centro.z) - radio - afan;
  const delPerro = companero
    ? Math.hypot(companero.x - centro.x, companero.z - centro.z) - radio
    : Number.POSITIVE_INFINITY;
  const lejos = Math.min(deQuien, delPerro);
  const { vuelo, marcha, espera } = estado;
  const susto = SUSTO + (vuelo > 0 ? RECELO : 0);
  // Con menos movimiento no hay vuelo: subirían y bajarían de golpe.
  const campana = quietos
    ? undefined
    : campanas.find(
        ({ punto, espanta = 0 }) =>
          Math.hypot(punto.x - centro.x, punto.z - centro.z) - radio < espanta,
      );
  const ahora =
    companero && delPerro < Math.min(susto, deQuien)
      ? companero
      : (lejos >= susto && campana?.punto) || visita.ahora;
  // Al anochecer se van a la cornisa como si alguien las espantara, y no bajan hasta que amanece.
  const duermen = horario !== undefined && !enHoras(horario, hora);
  const asusta = lejos < susto || campana !== undefined || duermen;
  if (quietos) return { ...estado, vuelo: asusta ? ARRIBA : 0, marcha: 0, espera: 0 };

  if (vuelo === 0 && marcha === 0) {
    if (!asusta) return { ...estado, reloj };
    return { reloj, vuelo: segundos, marcha: 1, espera: esperar(id, reloj), desde: puntoDe(ahora) };
  }
  if (vuelo === ARRIBA) {
    // Durmiendo también pasa la espera: si no, tendrían que cumplirla entera al amanecer.
    const queda = duermen || !asusta ? espera - segundos : espera;
    const falta = asusta ? Math.max(queda, ESPERA.minima / 3) : queda;
    if (falta > 0) return { ...estado, reloj, marcha: 0, espera: falta };
    return {
      ...estado,
      reloj,
      marcha: BAJADA,
      vuelo: ARRIBA + BAJADA * segundos,
      espera: 0,
      desde: puntoDe(ahora),
    };
  }
  const huye = asusta || marcha > 0;
  const cambio = (vuelo < BAJO ? DEVOLVERSE.bajo : DEVOLVERSE.alto) * segundos;
  const nueva = huye ? Math.min(marcha + cambio, 1) : Math.max(marcha - cambio, BAJADA);
  const va = Math.min(Math.max(vuelo + nueva * segundos, 0), ARRIBA);
  return {
    ...estado,
    reloj,
    vuelo: va,
    marcha: va === 0 || va === ARRIBA ? 0 : nueva,
    espera: huye && espera === 0 ? esperar(id, reloj) : espera,
  };
}

const puntoDe = ({ x, z }: Punto): Punto => ({ x, z });

const esperar = (id: string, reloj: number) =>
  ESPERA.minima + crearAzar(Math.floor(reloj), 'espera', id)() * ESPERA.mas;

/** Sale o entra según la hora, si nadie está mirando. */
function saleOEntra(
  { andanza: { centro, radio }, talla, horario }: Perro,
  { adentro, ...estado }: EstadoAnimal,
  { hora, seVe = () => false }: Visita,
): EstadoAnimal {
  const debe = horario !== undefined && !enHoras(horario, hora);
  const cambia = debe !== (adentro === true) && !seVe(centro, radio + talla);
  return (cambia ? debe : adentro) ? { ...estado, adentro: true } : estado;
}

function moverPerro(perro: Perro, antes: EstadoAnimal, visita: Visita): EstadoAnimal {
  const { andanza, talla } = perro;
  const estado = perro.horario ? saleOEntra(perro, antes, visita) : antes;
  if (estado.adentro) return estado;
  const { ahora, radio, segundos, quietos, vehiculo } = visita;
  if (quietos) return { ...estado, marcha: 0 };
  const estorba = (reloj: number, espacio: number) =>
    bultosDe(andanza, reloj, talla).some(
      ({ centro, radio: suyo }) =>
        Math.hypot(centro.x - ahora.x, centro.z - ahora.z) < suyo + radio + espacio,
    );
  if (vehiculo && seLeViene(vehiculo, andar(andanza, estado.reloj))) {
    const marcha = Math.min(estado.marcha + SALIR_HUYENDO * segundos, HUIR);
    const reloj = despertar(andanza, estado.reloj) + marcha * segundos;
    // Si no tiene para dónde, se queda y es el vehículo el que frena.
    return estorba(reloj, 0) ? { ...estado, marcha: 0 } : { ...estado, reloj, marcha };
  }
  const frena =
    estorba(estado.reloj + PREVER, RESPETO) || estorba(estado.reloj + PREVER / 2, RESPETO);
  const marcha = Math.min(Math.max(estado.marcha + (frena ? -FRENAR : FRENAR) * segundos, 0), 1);
  const reloj = estado.reloj + marcha * segundos;
  // Frenar toma un momento: si ni así alcanza, se detiene de una.
  if (marcha > 0 && estorba(reloj, 0)) return { ...estado, marcha: 0 };
  return { ...estado, reloj, marcha };
}

/** Lo que el jugador no puede pisar. Las palomas no están: ya se fueron cuando él llega. */
export const estorbosDeAnimales = ({ perros }: Animales, estados: EstadoDeAnimales) =>
  perros.flatMap(({ id, andanza, talla }) =>
    estados[id]?.adentro ? [] : bultosDe(andanza, estados[id]?.reloj ?? 0, talla),
  );

/** Entre dos pasos, para dibujar sin tirones. */
export function entreAnimales(
  a: EstadoDeAnimales,
  b: EstadoDeAnimales,
  parte: number,
): EstadoDeAnimales {
  const mezclar = (x: number, y: number) => x + (y - x) * parte;
  return Object.fromEntries(
    Object.entries(b).map(([id, hasta]) => {
      const desde = a[id] ?? hasta;
      return [
        id,
        {
          ...hasta,
          reloj: mezclar(desde.reloj, hasta.reloj),
          marcha: mezclar(desde.marcha, hasta.marcha),
          // Con menos movimiento pasan de un sitio al otro: mezclar las dejaría pintadas en el aire.
          vuelo:
            hasta.marcha === 0 && desde.marcha === 0
              ? hasta.vuelo
              : mezclar(desde.vuelo, hasta.vuelo),
        },
      ];
    }),
  );
}
