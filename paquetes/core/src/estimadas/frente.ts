import type { Azar } from '../azar/azar.ts';
import type { Detalle, Entre, Muestras, ReglasDeFachada } from '../ciudad/contrato.ts';
import type { Rango } from '../edificio/tramo.ts';
import type { De } from '../edificio/trazo.ts';

/** Metros. Lo que un vano se corre de su sitio, para que no queden contados con regla. */
const CORRIDO = 0.15;
/** Metros de muro a cada lado de un vano. */
const JUNTO_AL_VANO = 0.4;
/** Metros de muro entre un vano y lo que tiene encima: el alero o el piso siguiente. */
const DINTEL = 0.2;
/** Metros. Una ventana más baja no se pone. */
const VENTANA_BAJA = 0.6;
/** La proporción áurea reparte parejo cualquier parte de una fila. */
const SALTEADO = 0.618;
const BALCON = { alto: 1, vuelo: 0.45, sobra: 0.3, cada: 0.33 };
const REJA = { cada: 0.22, grueso: 0.035, vuelo: 0.1 };
const ZOCALO = 0.04;
const FRANJA = { debajo: 0.4, alto: 0.2, vuelo: 0.08 };
/** El canal cuelga del borde de la teja, que sale 0,9 m y baja 0,38. */
const CANAL = { baja: 0.46, vuelo: 0.99, alto: 0.14 };

/** Lo que comparten todos los muros de una casa: así sus dos frentes parecen de la misma. */
export interface Gusto {
  readonly paso: number;
  readonly puerta: { readonly ancho: number; readonly alto: number };
  readonly porton: boolean;
  readonly ventana: { readonly ancho: number; readonly base: number; readonly alto: number };
  readonly reja: boolean;
  readonly anchoArriba: number;
  /** Parte de los vanos de arriba que tienen balcón. */
  readonly balcones: number;
  readonly marco: { readonly ancho: number; readonly color: number } | undefined;
  readonly zocalo: { readonly alto: number; readonly color: number } | undefined;
  readonly franja: boolean;
  readonly canal: boolean;
  readonly muro: number;
  readonly carpinteria: number;
}

/** Siempre pide los números en el mismo orden: así el gusto de una casa no depende de sus muros. */
export function escogerGusto(reglas: ReglasDeFachada, azar: Azar): Gusto {
  const entre = ([desde, hasta]: Entre) => desde + (hasta - desde) * azar();
  const una = (lista: Muestras) => lista[Math.floor(azar() * lista.length)] ?? lista[0];
  const toca = (parte: number) => azar() < parte;
  const { puerta, porton, ventana, arriba, marco, zocalo, franja, canal } = reglas;
  const conMarco = toca(marco.parte);
  const colorDelMarco = una(marco.colores);
  const conZocalo = toca(zocalo.parte);
  const deZocalo = { alto: entre(zocalo.alto), color: una(zocalo.colores) };
  return {
    paso: entre(reglas.paso),
    puerta: { ancho: entre(puerta.ancho), alto: entre(puerta.alto) },
    porton: toca(porton.parte),
    ventana: { ancho: entre(ventana.ancho), base: entre(ventana.base), alto: entre(ventana.alto) },
    reja: toca(ventana.conReja),
    anchoArriba: entre(arriba.ancho),
    balcones: toca(arriba.conBalcon) ? arriba.balcones : 0,
    marco: conMarco ? { ancho: marco.ancho, color: colorDelMarco } : undefined,
    zocalo: conZocalo ? deZocalo : undefined,
    franja: toca(franja.parte),
    canal: toca(canal.parte),
    muro: una(reglas.muros),
    carpinteria: una(reglas.carpinteria),
  };
}

export interface Muro {
  readonly largo: number;
  /** El pedazo que da a la calle, en metros a lo largo del muro. */
  readonly libre: Rango;
  /** Hasta dónde llega el muro sin que lo tape el alero. */
  readonly tope: number;
  readonly altura: number;
  readonly pisos: number;
  readonly conAlero: boolean;
  /** El color de las rejas. */
  readonly hierro: number;
  /** Si una puerta de ese ancho puede ir ahí: a ras de la calle y sin nada delante. */
  readonly cabePuerta: (centro: number, ancho: number) => boolean;
}

/**
 * `adornos` va de 0 a 1. Si no caben todos, primero se van rejas y marcos, y luego los balcones, uno por uno: son
 * lo que más se ve de lejos.
 */
export function componerFrente(
  { largo, libre: [desde, hasta], tope, altura, pisos, conAlero, hierro, cabePuerta }: Muro,
  gusto: Gusto,
  { porPuerta, porton, arriba, franja, canal }: ReglasDeFachada,
  azar: Azar,
  adornos: number,
): Detalle[] {
  const ancho = hasta - desde;
  const { puerta, ventana, paso } = gusto;
  const marco = adornos === 1 ? gusto.marco : undefined;
  const mayor = Math.max(puerta.ancho, ventana.ancho, gusto.anchoArriba);
  if (ancho < mayor + JUNTO_AL_VANO * 2) return [];
  const aPuesto = (largoEnElMuro: number) => largo / 2 - largoEnElMuro;

  const cuantos = Math.max(1, Math.round(ancho / paso));
  const holgura = Math.max(0, Math.min(CORRIDO, (ancho / cuantos - mayor) / 2 - JUNTO_AL_VANO));
  const ejes = Array.from(
    { length: cuantos },
    (_, i) => desde + ((i + 0.5) / cuantos) * ancho + (azar() * 2 - 1) * holgura,
  );

  const alturaDePiso = altura / pisos;
  const altoDe = (base: number, alto: number, piso: number) =>
    Math.min(alto, Math.min(tope, alturaDePiso * (piso + 1)) - DINTEL - base);
  const detalles: Detalle[] = [];
  // Van a ras y sin cantos: son miles, y hundirlos obligaría a cortar cada muro.
  const vano = (en: number[], vanoAncho: number, base: number, alto: number) => {
    if (en.length === 0) return;
    const medidas = {
      ancho: vanoAncho,
      base,
      alto,
      soloCara: true,
      color: gusto.carpinteria,
    };
    detalles.push({ tipo: 'vano', en, ...medidas, ...(marco && { marco }) });
  };

  const puertas = escogerPuertas(ejes, Math.max(1, Math.round(ancho / porPuerta)), azar, (eje) =>
    cabePuerta(eje, puerta.ancho),
  );
  const [primera] = puertas;
  const cabePorton =
    gusto.porton &&
    primera !== undefined &&
    ancho / cuantos > porton.ancho + JUNTO_AL_VANO * 2 &&
    cabePuerta(primera, porton.ancho);
  const chicas = cabePorton ? puertas.slice(1) : puertas;
  if (cabePorton) vano([aPuesto(primera)], porton.ancho, 0, altoDe(0, porton.alto, 0));
  vano(chicas.map(aPuesto), puerta.ancho, 0, altoDe(0, puerta.alto, 0));

  const ventanas = ejes.filter((eje) => !puertas.includes(eje)).map(aPuesto);
  const altoDeVentana = altoDe(ventana.base, ventana.alto, 0);
  if (altoDeVentana > VENTANA_BAJA) {
    const conReja = adornos === 1 && gusto.reja && ventanas.length > 0;
    vano(ventanas, ventana.ancho, ventana.base, altoDeVentana);
    if (conReja) {
      detalles.push(...reja(ventanas, ventana.ancho, ventana.base, altoDeVentana, hierro));
    }
  }

  for (let piso = 1; piso < pisos; piso++) {
    const base = piso * alturaDePiso + arriba.base;
    const alto = altoDe(base, arriba.alto, piso);
    if (alto < arriba.ventana) continue;
    // Repartidos por turnos y no a la suerte: así una casa que lleva balcones nunca queda sin ninguno.
    const conBalcon = ejes
      .filter((_, i) => ((i + 1) * SALTEADO) % 1 < gusto.balcones * adornos)
      .map(aPuesto);
    const sinBalcon = ejes.map(aPuesto).filter((en) => !conBalcon.includes(en));
    vano(conBalcon, gusto.anchoArriba, base, alto);
    vano(sinBalcon, gusto.anchoArriba, base + alto - arriba.ventana, arriba.ventana);
    if (conBalcon.length > 0) detalles.push(balcon(conBalcon, gusto.anchoArriba, base));
    if (gusto.franja) {
      const enFranja = { en: [aPuesto((desde + hasta) / 2)], ancho, color: franja.color };
      const { debajo, alto: grueso, vuelo } = FRANJA;
      detalles.push({ tipo: 'relieve', ...enFranja, base: base - debajo, alto: grueso, vuelo });
    }
  }

  if (gusto.zocalo) detalles.push(...zocalo(gusto.zocalo, [desde, hasta], detalles, largo));
  if (gusto.canal && conAlero) {
    const { baja, vuelo, alto } = CANAL;
    const en = [aPuesto((desde + hasta) / 2)];
    detalles.push(lamina(en, [ancho, alto], altura - baja, vuelo, canal.color));
  }
  return detalles;
}

/** Al azar entre los sitios donde cabe una. Pueden salir menos de las pedidas. */
function escogerPuertas(
  ejes: readonly number[],
  pedidas: number,
  azar: Azar,
  cabe: (eje: number) => boolean,
): number[] {
  const sitios = ejes.filter(cabe).map((eje) => ({ eje, turno: azar() }));
  return sitios
    .toSorted((a, b) => a.turno - b.turno)
    .slice(0, pedidas)
    .map(({ eje }) => eje);
}

/** Barrotes y un travesaño, por delante de la hoja. */
function reja(
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  color: number,
): Detalle[] {
  const { cada, grueso, vuelo } = REJA;
  const cuantos = Math.max(2, Math.round(ancho / cada));
  const barrotes = en.flatMap((centro) =>
    Array.from({ length: cuantos + 1 }, (_, i) => centro + (i / cuantos - 0.5) * (ancho - grueso)),
  );
  return [
    lamina(barrotes, [grueso, alto], base, vuelo, color),
    lamina(en, [ancho, grueso], base + alto / 2, vuelo, color),
  ];
}

/** Un rectángulo sin cantos ni dorso: lo más liviano que se puede poner delante de un muro. */
function lamina(
  en: readonly number[],
  [ancho, alto]: readonly [number, number],
  base: number,
  vuelo: number,
  color: number,
): Detalle {
  const mitad = ancho / 2;
  const puntos = [
    [-mitad, 0],
    [-mitad, alto],
    [mitad, alto],
    [mitad, 0],
  ] as const;
  return { tipo: 'silueta', en, base, puntos, vuelo, soloCara: true, color };
}

const balcon = (en: number[], ancho: number, base: number): Detalle => {
  const { alto, vuelo, sobra, cada } = BALCON;
  const total = ancho + sobra * 2;
  const cantidad = Math.round(total / cada);
  return { tipo: 'baranda', en, ancho: total, base, alto, material: 'hierro', vuelo, cantidad };
};

/** Va de una puerta a otra: por delante de ellas parecería una grada. */
function zocalo(
  { alto, color }: NonNullable<Gusto['zocalo']>,
  [desde, hasta]: Rango,
  detalles: readonly Detalle[],
  largo: number,
): Detalle[] {
  const cortes = detalles
    .filter((detalle): detalle is De<'vano'> => detalle.tipo === 'vano' && detalle.base === 0)
    .flatMap(({ en, ancho, marco }) =>
      en.map((puesto) => {
        const mitad = ancho / 2 + (marco?.ancho ?? 0);
        return [largo / 2 - puesto - mitad, largo / 2 - puesto + mitad] as const;
      }),
    )
    .toSorted(([a], [b]) => a - b);
  const bordes = [desde, ...cortes.flat(), hasta];
  return bordes.flatMap((inicio, i): Detalle[] => {
    const fin = bordes[i + 1];
    if (i % 2 === 1 || fin === undefined || fin - inicio < 0.05) return [];
    const en = [largo / 2 - (inicio + fin) / 2];
    return [{ tipo: 'relieve', en, ancho: fin - inicio, base: 0, alto, vuelo: ZOCALO, color }];
  });
}
