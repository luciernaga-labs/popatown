import { type Azar, crearAzar } from '../azar/azar.ts';
import type { Ciudad, Motor, Superficie } from '../ciudad/contrato.ts';
import { type CampanaPuesta, toquesEntre, ubicarCampanas } from '../mapa/campanas.ts';
import { metrosEntre } from '../mapa/medir.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { LLUVIA_FUERTE } from '../tiempo/tiempo.ts';
import { fuerzaDelViento } from '../viento/viento.ts';
import { fuerzaA, type Llega, llegar, masCercano, repartirVoces } from './espacio.ts';
import { largoDelRitmo, PISADAS, type PisoSonoro } from './golpes.ts';
import { girar } from './motores.ts';
import { type Andar, andarMoto, MOTOS, mezclarMoto } from './motos.ts';
import type { Oido, Tapado } from './oido.ts';

/** Algo que suena seguido. Mientras vuelva con la misma clave es el mismo, y solo cambia de volumen o de sitio. */
export interface Voz extends Llega {
  readonly clave: string;
  /** Su nombre en `crearRecetas`. */
  readonly onda: string;
  /** Qué tan rápido va frente a como se fabricó. */
  readonly tono: number;
  /** Segundos del bucle en que empieza. */
  readonly empieza: number;
}

/** Algo que suena una vez, dentro de esos segundos. */
export interface Golpe extends Llega {
  readonly onda: string;
  readonly tono: number;
  readonly en: number;
}

export interface Mezcla {
  readonly voces: readonly Voz[];
  readonly golpes: readonly Golpe[];
}

/** El volumen de cada cosa, de cerca. Aquí se equilibra todo: las ondas salen parejas de la fábrica. */
const VOLUMEN = {
  murmullo: 0.3,
  agua: 0.42,
  hojas: 0.3,
  lluvia: 0.34,
  grillos: 0.18,
  calle: 0.34,
  moto: 0.36,
  automatica: 0.3,
  carro: 0.45,
  diesel: 0.8,
  propio: 0.42,
  rodadura: 0.3,
  monopatin: 0.34,
  ritmo: 0.75,
  paso: 0.16,
  unas: 0.05,
  jadeo: 0.07,
  ladrido: 0.28,
  uy: 0.2,
  arrullo: 0.13,
  aleteo: 0.3,
  canto: 0.26,
  campana: 0.42,
} as const;

/** El pito del carro propio, mientras se oprime. */
export const PITO: Voz = {
  ...{ clave: 'pito', onda: 'pito', tono: 1, empieza: 0 },
  ...{ fuerza: 0.95, lado: 0, brillo: 11_000 },
};

/** Por debajo no se oye: ni se enciende. */
const CALLADO = 0.004;

/** Metros a los que algo suena completo y a los que se pierde. */
const ALCANCES = {
  motor: [4, 75],
  ritmo: [5, 80],
  ave: [8, 80],
  paloma: [3, 25],
  perro: [2, 20],
  uy: [3, 30],
} as const;
/** Una campana suena desde lo alto: baja menos con la distancia. */
const CAMPANA_CERCA = 45;

/** Metros a los que un árbol todavía se oye. */
const ARBOL = 30;
/** Cuánto aire se oye donde no hay árboles, y cuántos grillos. */
const SIN_ARBOLES = { hojas: 0.12, grillos: 0.35 } as const;

/** Qué parte de los grillos se calla con un aguacero, y qué parte de los cantos. */
const CALLA_LA_LLUVIA = 0.9;

/** Con esta parte de la gente ya no se oye un murmullo: los pocos que quedan van solos. */
const POCOS = 0.1;
const conversan = (parte: number) => Math.max(0, parte - POCOS) / (1 - POCOS);

/** Metros de un paso, y a cuánto por segundo ya se corre. */
const PASO = { caminando: 0.785, corriendo: 1.57, corre: 3.2 } as const;
/** Metros por segundo. Un salto más grande no es caminar: es bajarse de un carro. */
const MUY_RAPIDO = 9;
const QUIETO = 0.3;

/** Segundos de desfase entre la música y quienes bailan que ya se notan. */
const DESFASE = 0.12;

export interface Mezclador {
  /** Qué suena después de esos segundos. */
  mezclar(oido: Oido, tapado: Tapado, segundos: number): Mezcla;
}

/** Decide qué se oye, sin tocar el navegador. `motores` es cuántos suenan a la vez. */
export function crearMezclador(ciudad: Ciudad, motores: number): Mezclador {
  const { sonidos = {}, viento, arboles = [], aves = [] } = ciudad;
  const proyeccion = crearProyeccion(ciudad.origen);
  const { aMetros } = proyeccion;
  const fondos = (sonidos.fondos ?? []).map((uno) => ({
    ...uno,
    trazado: uno.trazado.map(aMetros),
  }));
  const copas = arboles.map(({ en }) => aMetros(en));
  const bailes = (ciudad.gente?.bailes ?? []).flatMap((baile) => {
    const compases = sonidos.ritmos?.[baile.id];
    if (!compases) return [];
    const { id, negocio, pulso, en } = baile;
    return [{ id, negocio, punto: aMetros(en), largo: largoDelRitmo(compases, pulso) }];
  });
  const cantan = new Map(aves.map(({ id }) => [id, sonidos.cantos?.[id]]));

  const azar = crearAzar(1, 'mezcla', ciudad.id);
  const cadaTanto = crearTurnos(azar);
  const andar = crearPasos(azar);
  const acompanar = crearCompanero(azar);
  const tocarCampanas = crearCampanas(ubicarCampanas(sonidos, proyeccion));
  const musica = crearMusica();
  let sonaban: ReadonlySet<string> = new Set();
  let carrosAntes = new Map<string, Andar & { readonly metros: number }>();
  let volaban = new Set<string>();
  let sustos = 0;
  let sinSusto = ENTRE_SUSTOS;

  const ambientar = (oido: Oido): Voz[] => {
    const { en, hora, carros, tiempo } = oido;
    const lluvia = tiempo?.lluvia ?? 0;
    const verde =
      1 - Math.exp(-copas.reduce((s, copa) => s + sobra(metrosEntre(copa, en)), 0) / 1.6);
    const sopla = viento ? fuerzaDelViento(viento, hora, tiempo?.viento) : 0;
    const parejo = (fuerza: number): Llega => ({ fuerza, lado: 0, brillo: 11_000 });
    const pasan = carros.reduce(
      (suma, { rapidez, ...carro }) =>
        suma + Math.min(rapidez / 8, 1) / (1 + (metrosEntre(carro, en) / 45) ** 2),
      0,
    );
    const deSitio = (cual: 'murmullo' | 'agua'): Llega => {
      const llegan = fondos
        .filter(({ suena }) => suena === cual)
        .map(({ trazado, cerca, alcance, segun }) => {
          const llega = llegar(masCercano(trazado, en), oido, cerca, alcance);
          return { ...llega, fuerza: llega.fuerza * (segun ? conversan(oido.partes[segun]) : 1) };
        });
      return llegan.reduce((a, b) => (b.fuerza > a.fuerza ? b : a), parejo(0));
    };
    return [
      ...aLosLados('murmullo', deSitio('murmullo'), VOLUMEN.murmullo),
      ...aLosLados('agua', deSitio('agua'), VOLUMEN.agua),
      ...aLosLados(
        'hojas',
        parejo((0.12 + 0.88 * sopla) * mezclarA(SIN_ARBOLES.hojas, verde)),
        VOLUMEN.hojas,
      ),
      ...aLosLados(
        'grillos',
        parejo(
          sonidos.grillos
            ? fuerzaA(sonidos.grillos, hora) *
                mezclarA(SIN_ARBOLES.grillos, verde) *
                (1 - CALLA_LA_LLUVIA * lluvia)
            : 0,
        ),
        VOLUMEN.grillos,
      ),
      // Una llovizna casi no suena, y un aguacero suena más agudo.
      ...aLosLados(
        'lluvia',
        { fuerza: lluvia ** 0.7, lado: 0, brillo: 3500 + 7500 * lluvia },
        VOLUMEN.lluvia,
      ),
      ...aLosLados('calle', parejo(1 - Math.exp(-pasan / 4)), VOLUMEN.calle),
    ];
  };

  const oirCarros = (oido: Oido, tapado: Tapado, segundos: number): Voz[] => {
    const cerca = oido.carros.flatMap((carro) => {
      const motor = sonidos.motores?.[carro.vehiculo];
      if (!motor) return [];
      const llega = llegar(carro, oido, ...ALCANCES.motor);
      const fuerza = llega.fuerza * VOLUMEN[motor];
      return fuerza > CALLADO ? [{ clave: carro.clave, carro, motor, fuerza }] : [];
    });
    // Mirar si una casa tapa cuesta: solo se pregunta por los que pueden ganar puesto.
    const oidos = repartirVoces(cerca, sonaban, motores * 2).map((uno) => ({
      ...uno,
      ...escalar(llegar(uno.carro, oido, ...ALCANCES.motor, tapado(uno.carro)), VOLUMEN[uno.motor]),
    }));
    const suenan = repartirVoces(oidos, sonaban, motores);
    sonaban = new Set(suenan.map(({ clave }) => clave));
    const ahora: typeof carrosAntes = new Map();
    const voces = suenan.flatMap(({ clave, carro, motor, ...llega }) => {
      const metros = metrosEntre(carro, oido.en);
      const antes = carrosAntes.get(clave);
      const seAcerca = antes && segundos > 0 ? (antes.metros - metros) / segundos : 0;
      const { va, voces } = sonarMotor(clave, motor, antes, carro.rapidez, segundos);
      ahora.set(clave, { ...va, metros });
      const tono = doppler(seAcerca) * suyo(clave);
      return voces.map((voz) => ({
        ...voz,
        ...escalar(llega, voz.fuerza),
        tono: voz.tono * tono,
        empieza: empiezaEn(clave),
      }));
    });
    carrosAntes = ahora;
    return voces;
  };

  let propio: Andar | undefined;
  const oirLoPropio = ({ va, vehiculo, rapidez }: Oido, segundos: number): Voz[] => {
    const aqui = (fuerza: number): Llega => ({ fuerza, lado: 0, brillo: 11_000 });
    if (va === 'monopatin') {
      const parte = Math.min(rapidez / 7, 1);
      return [
        {
          ...aqui(VOLUMEN.monopatin * parte ** 0.7),
          ...{ clave: 'monopatin', onda: 'monopatin', tono: 0.55 + 0.6 * parte, empieza: 0 },
        },
      ];
    }
    const motor = va === 'carro' ? sonidos.motores?.[vehiculo ?? ''] : undefined;
    const antes = propio;
    propio = undefined;
    if (!motor) return [];
    const { va: anda, voces } = sonarMotor('propio', motor, antes, rapidez, segundos);
    propio = anda;
    const rueda = Math.min(rapidez / 12, 1);
    // Una moto propia guarda con el carro propio la misma proporción que en la calle, y nada lo pasa.
    const volumen = VOLUMEN.propio * Math.min(VOLUMEN[motor] / VOLUMEN.carro, 1);
    return [
      ...voces.map((voz) => ({ ...voz, ...aqui(volumen * voz.fuerza) })),
      {
        ...aqui(VOLUMEN.rodadura * rueda),
        ...{ clave: 'rodadura', onda: 'rodadura', tono: 0.7 + 0.5 * rueda, empieza: 0 },
      },
    ];
  };

  const oirBailes = (oido: Oido, tapado: Tapado, segundos: number): Voz[] =>
    bailes.flatMap(({ id, negocio, punto, largo }) => {
      const abierto = negocio === undefined || oido.abiertos.includes(negocio);
      const suena = abierto && (oido.tiempo?.lluvia ?? 0) < LLUVIA_FUERTE;
      const llega = llegar(punto, oido, ...ALCANCES.ritmo);
      if (!suena || llega.fuerza * VOLUMEN.ritmo < CALLADO) return musica.callar(id);
      const conMuros = llegar(punto, oido, ...ALCANCES.ritmo, tapado(punto));
      const { vez, empieza } = musica.seguir(id, oido.bailando, segundos, largo);
      return [
        {
          ...escalar(conMuros, VOLUMEN.ritmo),
          ...{ clave: `ritmo-${id}-${vez}`, onda: `ritmo-${id}`, tono: 1, empieza },
        },
      ];
    });

  const oirAnimales = (oido: Oido, segundos: number): Golpe[] => {
    const golpes: Golpe[] = [];
    const turnos = new Map<string, Punto[]>();
    for (const { id, x, z } of oido.aves) {
      const suyas = turnos.get(id);
      if (suyas) suyas.push({ x, z });
      else turnos.set(id, [{ x, z }]);
    }
    for (const [id, sitios] of turnos) {
      const canto = cantan.get(id);
      const sitio = sitios[Math.floor(azar() * sitios.length)];
      if (!canto || !sitio || !cadaTanto(id, canto.cada, segundos)) continue;
      if (azar() < CALLA_LA_LLUVIA * (oido.tiempo?.lluvia ?? 0)) continue;
      const llega = escalar(llegar(sitio, oido, ...ALCANCES.ave), VOLUMEN.canto);
      golpes.push({ ...llega, onda: `canto-${id}`, tono: 0.97 + azar() * 0.06, en: 0 });
    }
    const vuelan = new Set<string>();
    for (const { id, vuelan: enElAire, ...sitio } of oido.palomas) {
      if (enElAire) vuelan.add(id);
      const llega = llegar(sitio, oido, ...ALCANCES.paloma);
      if (enElAire && !volaban.has(id)) {
        golpes.push({ ...escalar(llega, VOLUMEN.aleteo), onda: 'aleteo', tono: 1, en: 0 });
      }
      if (!enElAire && cadaTanto(id, ARRULLOS, segundos)) {
        const tono = 0.93 + azar() * 0.14;
        golpes.push({ ...escalar(llega, VOLUMEN.arrullo), onda: 'arrullo', tono, en: 0 });
      }
    }
    volaban = vuelan;
    return golpes;
  };

  /** Cada voz con su tono. Si son varios a la vez, solo se oye a uno. */
  const asustarse = (oido: Oido, segundos: number): Golpe[] => {
    const { susto } = oido;
    sinSusto += segundos;
    if (!susto || susto.numero === sustos) return [];
    sustos = susto.numero;
    if (sinSusto < ENTRE_SUSTOS) return [];
    sinSusto = 0;
    const llega = escalar(llegar(susto, oido, ...ALCANCES.uy), VOLUMEN.uy);
    return [{ ...llega, onda: 'uy', tono: 0.68 + azar() * 0.5, en: 0 }];
  };

  return {
    mezclar: (oido, tapado, segundos) => ({
      voces: [
        ...ambientar(oido),
        ...oirCarros(oido, tapado, segundos),
        ...oirLoPropio(oido, segundos),
        ...oirBailes(oido, tapado, segundos),
      ].filter(({ fuerza }) => fuerza > CALLADO),
      golpes: [
        ...andar(oido, segundos),
        ...acompanar(oido, segundos),
        ...oirAnimales(oido, segundos),
        ...asustarse(oido, segundos),
        ...tocarCampanas(oido, segundos),
      ].filter(({ fuerza }) => fuerza > CALLADO),
    }),
  };
}

/** Segundos entre un «¡uy!» y otro. */
const ENTRE_SUSTOS = 0.9;
/** Segundos entre un arrullo y otro. */
const ARRULLOS = [5, 13] as const;

const sobra = (metros: number) => Math.max(0, 1 - metros / ARBOL) ** 2;
const mezclarA = (minimo: number, parte: number) => minimo + (1 - minimo) * parte;
const escalar = (llega: Llega, veces: number): Llega => ({
  ...llega,
  fuerza: llega.fuerza * veces,
});
/** El tono sube si se acerca y baja si se aleja. */
const doppler = (seAcerca: number) => 1 + Math.min(Math.max(seAcerca, -20), 20) / 340;
/** Dos motos iguales no suenan igual. */
const suyo = (clave: string) => 0.93 + crearAzar(1, 'motor', clave)() * 0.14;
/** Segundo del bucle en que empieza: dos que salen a la vez no explotan a la vez. */
const empiezaEn = (clave: string) => crearAzar(1, 'empieza', clave)() * 4;

/** El mismo bucle a cada lado, corrido y a otra velocidad: suena ancho y tarda mucho más en repetirse. */
function aLosLados(onda: string, { fuerza, lado, brillo }: Llega, volumen: number): Voz[] {
  // Con las dos a la vez se oiría más fuerte.
  const cada = fuerza * volumen * Math.SQRT1_2;
  return [
    {
      ...{ clave: `${onda}-a`, onda, tono: 1, empieza: 0 },
      fuerza: cada,
      lado: lado - 0.55,
      brillo,
    },
    {
      ...{ clave: `${onda}-b`, onda, tono: 0.93, empieza: 5 },
      fuerza: cada,
      lado: lado + 0.55,
      brillo,
    },
  ].map((voz) => ({ ...voz, lado: Math.min(Math.max(voz.lado, -1), 1) }));
}

type VozDeMotor = Pick<Voz, 'clave' | 'onda' | 'tono' | 'fuerza' | 'empieza'>;

/** Los bucles de un motor, y cómo queda para la próxima pregunta. */
function sonarMotor(
  clave: string,
  motor: Motor,
  antes: Andar | undefined,
  rapidez: number,
  segundos: number,
): { readonly va: Andar; readonly voces: readonly VozDeMotor[] } {
  const poner = (como: string, fuerza: number, tono: number): VozDeMotor => ({
    ...{ clave: `${clave}-${como}`, onda: `${motor}-${como}`, fuerza, tono, empieza: 0 },
  });
  if (motor === 'moto' || motor === 'automatica') {
    const va = andarMoto(MOTOS[motor], antes, rapidez, segundos);
    const voces = mezclarMoto(MOTOS[motor], va).map(({ estado, fuerza, tono }) =>
      poner(estado, fuerza, tono),
    );
    return { va, voces };
  }
  const giro = girar(motor, rapidez);
  const acelera = antes && segundos > 0 ? (rapidez - antes.rapidez) / segundos : 0;
  // Al acelerar ruge, y al soltar el acelerador se calla un poco.
  const empuja = 1 + Math.min(Math.max(acelera / 3, -0.8), 1) * 0.35;
  // Quieto suena un bucle y andando otro. Entre los dos se pasa sin que baje el volumen.
  const angulo = (giro.andando * Math.PI) / 2;
  return {
    va: { rapidez, vueltas: 0, gas: 0, cambio: 0, pasando: 0 },
    voces: [
      poner('ralenti', Math.cos(angulo) * 0.4, giro.ralenti),
      poner('marcha', Math.sin(angulo) * empuja * 0.74, giro.marcha),
    ],
  };
}

/** Dice si ya le toca a cada quien, con pausas al azar. La primera vez no suenan todos de una. */
function crearTurnos(azar: Azar) {
  const faltan = new Map<string, number>();
  return (id: string, [desde, hasta]: readonly [number, number], segundos: number): boolean => {
    const pausa = () => desde + azar() * (hasta - desde);
    const falta = (faltan.get(id) ?? pausa() * 0.5) - segundos;
    faltan.set(id, falta > 0 ? falta : pausa());
    return falta <= 0;
  };
}

const PISOS: Readonly<Record<Superficie, PisoSonoro>> = {
  calzada: 'duro',
  anden: 'duro',
  piedra: 'duro',
  pasto: 'pasto',
  tierra: 'tierra',
};

/** Los pasos de quien juega. Cada uno sale en su momento exacto, aunque solo se pregunte de vez en cuando. */
function crearPasos(azar: Azar) {
  let antes: Punto | undefined;
  let rapidez = 0;
  let falta = 0;
  let cual = 0;
  return ({ en, va, piso }: Oido, segundos: number): Golpe[] => {
    const medida = antes && segundos > 0 ? metrosEntre(antes, en) / segundos : 0;
    antes = en;
    if (va !== 'pie' || medida < QUIETO || medida > MUY_RAPIDO) {
      rapidez = 0;
      falta = PASO.caminando * 0.3;
      return [];
    }
    // Los cuadros no caen parejos con las preguntas: sin suavizar, los pasos cojearían.
    rapidez = rapidez === 0 ? medida : rapidez + (medida - rapidez) * 0.35;
    const corre = rapidez > PASO.corre;
    const golpes: Golpe[] = [];
    let metros = falta;
    for (; metros < rapidez * segundos; metros += corre ? PASO.corriendo : PASO.caminando) {
      cual = (cual + 1 + Math.floor(azar() * (PISADAS - 1))) % PISADAS;
      golpes.push({
        onda: `paso-${PISOS[piso]}-${cual}`,
        fuerza: VOLUMEN.paso * (corre ? 1.5 : 1) * (0.85 + azar() * 0.3),
        lado: golpes.length % 2 === 0 ? -0.08 : 0.08,
        brillo: 11_000,
        tono: 0.96 + azar() * 0.08,
        en: metros / rapidez,
      });
    }
    falta = metros - rapidez * segundos;
    return golpes;
  };
}

/** Cuántas pisadas por metro da un perro, y cuántas por segundo se alcanzan a distinguir. */
const PATAS = { porMetro: 2.4, maximo: 9 } as const;
/** Segundos entre un jadeo y otro, y entre dos saludos. */
const RESPIRA = 2.4;
const ENTRE_SALUDOS = 45;

/** Quien acompaña: las uñas en el piso, el jadeo después de correr y un saludo al bajarse del carro. */
function crearCompanero(azar: Azar) {
  let cansado = 0;
  let falta = 0;
  let respira = 0;
  let sinSaludar = ENTRE_SALUDOS;
  let ibaSubido = false;
  return (oido: Oido, segundos: number): Golpe[] => {
    const { companero, piso } = oido;
    if (!companero) return [];
    const { rapidez, subido } = companero;
    const golpes: Golpe[] = [];
    const llega = llegar(companero, oido, ...ALCANCES.perro);
    const sonar = (onda: string, volumen: number, en = 0) =>
      golpes.push({ ...escalar(llega, volumen), onda, tono: 0.94 + azar() * 0.12, en });
    sinSaludar += segundos;
    if (ibaSubido && !subido && sinSaludar > ENTRE_SALUDOS) {
      sinSaludar = 0;
      sonar('ladrido', VOLUMEN.ladrido, 0.4);
    }
    ibaSubido = subido;
    if (subido) return golpes;
    cansado = Math.min(Math.max(cansado + segundos * (rapidez > 3 ? 1 : -0.4), 0), 12);
    respira -= segundos;
    if (rapidez < 1 && cansado > 2 && respira <= 0) {
      respira = RESPIRA;
      sonar('jadeo', VOLUMEN.jadeo * Math.min(cansado / 6, 1));
    }
    if (rapidez < QUIETO || PISOS[piso] !== 'duro') return golpes;
    const cada = 1 / Math.min(rapidez * PATAS.porMetro, PATAS.maximo);
    for (; falta < segundos; falta += cada * (0.85 + azar() * 0.3)) {
      sonar('unas', VOLUMEN.unas * (0.5 + azar() * 0.5), falta);
    }
    falta -= segundos;
    return golpes;
  };
}

/** Guarda los toques que faltan: entre uno y otro la persona sigue caminando. */
function crearCampanas(campanas: readonly CampanaPuesta[]) {
  let antes: number | undefined;
  let pendientes: { readonly campana: CampanaPuesta; readonly falta: number }[] = [];
  return (oido: Oido, segundos: number): Golpe[] => {
    const { hora } = oido;
    for (const { campana, toque } of toquesEntre(campanas, antes ?? hora, hora)) {
      const { golpes, cada } = toque;
      for (let i = 0; i < golpes; i++) pendientes.push({ campana, falta: i * cada });
    }
    antes = hora;
    const yaTocan = pendientes.filter(({ falta }) => falta < segundos);
    pendientes = pendientes
      .filter(({ falta }) => falta >= segundos)
      .map(({ campana, falta }) => ({ campana, falta: falta - segundos }));
    return yaTocan.map(({ campana: { id, punto, alcance }, falta }) => ({
      ...escalar(llegar(punto, oido, CAMPANA_CERCA, alcance), VOLUMEN.campana),
      onda: `campana-${id}`,
      tono: 1,
      en: falta,
    }));
  };
}

/**
 * Lleva la cuenta de cada parlante. La música no se detiene al mirar a otro lado, pero quienes bailan sí: al
 * volver, empieza otra vez en el golpe de ellos.
 */
function crearMusica() {
  const puestas = new Map<string, { vez: number; empieza: number; va: number; baile: number }>();
  let veces = 0;
  return {
    callar(id: string): [] {
      puestas.delete(id);
      return [];
    },
    seguir(id: string, bailando: number, segundos: number, largo: number) {
      const antes = puestas.get(id);
      const va = (antes?.va ?? 0) + segundos;
      const corrida = (((va - bailando) % largo) + largo) % largo;
      const desfase = Math.min(corrida, largo - corrida);
      const bailan = antes && bailando > antes.baile;
      if (!antes || (bailan && desfase > DESFASE)) {
        veces += 1;
        const nueva = { vez: veces, empieza: bailando % largo, va: bailando, baile: bailando };
        puestas.set(id, nueva);
        return nueva;
      }
      const sigue = { ...antes, va, baile: bailando };
      puestas.set(id, sigue);
      return sigue;
    },
  };
}
