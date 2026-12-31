/** Qué tiempo hace, venga de donde venga. Todo va de 0 a 1. */
export interface Tiempo {
  /** Qué parte del cielo está cubierta, además de las nubes de siempre. Con 1 no sale el sol. */
  readonly nublado: number;
  /** 0 es seco, 0,3 una llovizna y 1 un aguacero. */
  readonly lluvia: number;
  /** Lo menos que sopla. Si a esa hora la ciudad tiene más viento, manda el de ella. */
  readonly viento: number;
}

/** El tiempo que hay en un momento, y lo que dejó en el piso. */
export interface EstadoDelTiempo extends Tiempo {
  /** Cuánta agua hay en el piso, de 0 a 1. */
  readonly mojado: number;
}

/** Desde aquí nadie sigue con lo que hacía al descubierto. */
export const LLUVIA_FUERTE = 0.6;

/** Segundos reales que tarda cada cosa en ir de 0 a 1. */
const TARDA = { nublarse: 30, llover: 25, soplar: 12, mojarse: 35, secarse: 150 } as const;
/** Lo cubierto que debe estar el cielo para que empiece a llover. */
const YA_LLUEVE = 0.75;
/** Una llovizna no hace charcos, pero moja. */
const MOJA_AL_MENOS = 0.55;

const cubrir = ({ nublado, lluvia }: Tiempo) => (lluvia > 0 ? 1 : nublado);
const empapar = (lluvia: number) => (lluvia > 0 ? Math.min(MOJA_AL_MENOS + lluvia * 0.65, 1) : 0);

/** Como si ese tiempo llevara rato. */
export const asentar = (pedido: Tiempo): EstadoDelTiempo => ({
  ...pedido,
  nublado: cubrir(pedido),
  mojado: empapar(pedido.lluvia),
});

/** Va del tiempo que hay al pedido, poco a poco: se nubla antes de llover y escampa antes de despejar. */
export function pasarTiempo(
  estado: EstadoDelTiempo,
  pedido: Tiempo,
  segundos: number,
): EstadoDelTiempo {
  const hacia = (va: number, meta: number, tarda: number) =>
    va < meta ? Math.min(va + segundos / tarda, meta) : Math.max(va - segundos / tarda, meta);
  const cielo = estado.lluvia > 0 ? 1 : cubrir(pedido);
  const nublado = hacia(estado.nublado, cielo, TARDA.nublarse);
  const lluvia = hacia(estado.lluvia, nublado < YA_LLUEVE ? 0 : pedido.lluvia, TARDA.llover);
  const agua = empapar(lluvia);
  const mojado = hacia(
    estado.mojado,
    agua,
    agua > estado.mojado ? TARDA.mojarse / Math.max(lluvia, 0.2) : TARDA.secarse,
  );
  const viento = hacia(estado.viento, pedido.viento, TARDA.soplar);
  const quieto =
    nublado === estado.nublado &&
    lluvia === estado.lluvia &&
    viento === estado.viento &&
    mojado === estado.mojado;
  return quieto ? estado : { nublado, lluvia, viento, mojado };
}
