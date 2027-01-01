import type { Detalle, Estilo, Rumbo } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { ladosDe } from '../malla/planos.ts';
import { ponerAdorno } from './adorno.ts';
import { ponerBaranda } from './baranda.ts';
import { anotarHoja, type HojaPuesta } from './hojas.ts';
import { esHondo, GROSOR_MURO, type Hueco, huecoEn, huecosDe, ponerPared } from './pared.ts';
import { HACIA, ponerAbanico, ponerCaja, type Rango, type Tramo, ubicar } from './tramo.ts';
import { type De, ladosDelArco, ponerAro, ponerTrazo, trazarVano } from './trazo.ts';

type Colores = Estilo['colores'];

/** Metros que sobresalen del muro. El marco tapa el borde del vano. */
const VUELO_VANO = 0.05;
const VUELO_MARCO = 0.1;
/** Metros que sale un marco sin cantos: queda detrás de la hoja, y la hoja le tapa el centro. */
const VUELO_MARCO_PLANO = 0.03;
/** Metros que una silueta se mete detrás del muro. Sin ellos, un remate visto desde el aire sería una lámina. */
const FONDO_SILUETA = 0.3;
/** Metros. El suelo sigue por debajo del edificio: a la misma altura, los dos parpadearían. */
const SOBRE_EL_SUELO = 0.02;
/** Metros. Con marco, el piso del vano sale del muro y se monta en el peldaño o la cornisa que tenga a su altura. */
const SOBRE_LA_GRADA = 0.01;
const LADOS_TORNEADO = 8;
const DIENTE = { ancho: 0.35, alto: 0.2, cada: 1 };

/** `miras` son todos los rumbos con receta: hacia ellos dobla lo que recorre el frente completo. */
export function ponerDetalles(
  malla: Malla,
  tramo: Tramo,
  detalles: readonly Detalle[],
  miras: readonly Rumbo[],
  estilo: Estilo,
  hojas?: HojaPuesta[],
): void {
  const { colores } = estilo;
  for (const detalle of detalles) {
    // Las letras no son muro: van en su propia malla, con su imagen.
    if (detalle.tipo === 'letrero') continue;
    if (detalle.tipo === 'relieve') {
      for (const pedazo of pedazosDelRelieve(tramo, detalle, miras, detalles)) {
        ponerRelieve(malla, tramo, pedazo, detalle, colores);
      }
      continue;
    }
    for (const en of detalle.en) {
      const centro = centroDe(tramo, en);
      if (detalle.tipo === 'vano') {
        if (esHondo(detalle)) ponerHueco(malla, tramo, huecoEn(centro, detalle), estilo, hojas);
        else {
          const desde = malla.posiciones.length / 3;
          ponerVano(malla, tramo, centro, detalle, colores);
          anotarHoja(hojas, malla, desde, tramo, centro, detalle);
        }
      } else if (detalle.tipo === 'silueta') ponerRemate(malla, tramo, centro, detalle, colores);
      else if (detalle.tipo === 'columna') ponerColumna(malla, tramo, centro, detalle, colores);
      else if (detalle.tipo === 'torneado') ponerTorneado(malla, tramo, centro, detalle);
      else if (detalle.tipo === 'baranda') {
        const exenta = detalle.vuelo === 0 && !tieneVanoDetras(tramo, centro, detalle, detalles);
        ponerBaranda(malla, tramo, centro, detalle, exenta, colores);
      } else if (detalle.tipo === 'adorno') ponerAdorno(malla, tramo, centro, detalle);
      else ponerReloj(malla, tramo, centro, detalle, colores);
    }
  }
}

/** `u` va hacia la izquierda de quien mira, y los puestos hacia la derecha. */
export const centroDe = ({ largo }: Tramo, en: number) => largo / 2 - en;

const tieneVanoDetras = (
  tramo: Tramo,
  centro: number,
  { base }: De<'baranda'>,
  detalles: readonly Detalle[],
) =>
  huecosDe(tramo, detalles).some(
    ({ centro: otro, vano }) =>
      Math.abs(otro - centro) < vano.ancho / 2 && vano.base <= base && base < vano.base + vano.alto,
  );

/** Un pedazo de relieve. Sin `puntas` no se dibujan sus dos extremos, porque los tapa un marco. */
interface Pedazo {
  readonly lados: Rango;
  readonly puntas: boolean;
}

function pedazosDelRelieve(
  tramo: Tramo,
  { en, ancho = 0, base, alto, vuelo }: De<'relieve'>,
  miras: readonly Rumbo[],
  detalles: readonly Detalle[],
): Pedazo[] {
  if (en) {
    return en.map((puesto) => {
      const centro = centroDe(tramo, puesto);
      return { lados: [centro - ancho / 2, centro + ancho / 2], puntas: true };
    });
  }
  // Una moldura corrida se interrumpe en los vanos hondos, o cruzaría la puerta por el aire.
  const [s0, s1] = deLadoALado(tramo, vuelo, miras);
  const estorbos = huecosDe(tramo, detalles)
    .filter(({ vano }) => vano.base < base + alto && vano.base + vano.alto > base)
    .toSorted((a, b) => a.centro - b.centro);
  const tapada = vuelo <= VUELO_MARCO && estorbos.every(({ vano }) => vano.marco);
  const cortes = estorbos.flatMap(({ centro, vano: { ancho: hueco, marco } }) => {
    const mitad = hueco / 2 + (marco?.ancho ?? 0);
    return [centro - mitad, centro + mitad];
  });
  const bordes = [s0, ...cortes, s1];
  return bordes.flatMap((desde, i): Pedazo[] => {
    const hasta = bordes[i + 1];
    if (i % 2 === 1 || hasta === undefined || hasta <= desde) return [];
    const enMedio = i > 0 && i + 2 < bordes.length;
    return [{ lados: [desde, hasta], puntas: !(tapada && enMedio) }];
  });
}

/** El frente entero, más lo que haga falta para cerrar la esquina con el relieve del lado vecino. */
function deLadoALado({ u, largo }: Tramo, vuelo: number, miras: readonly Rumbo[]): Rango {
  const hayFrente = (lado: 1 | -1) =>
    miras.some((mira) => (HACIA[mira].x * u.x + HACIA[mira].z * u.z) * lado > 0.7);
  return [hayFrente(-1) ? -vuelo : 0, largo + (hayFrente(1) ? vuelo : 0)];
}

export function ponerVano(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  {
    ancho,
    base,
    alto,
    forma = 'recto',
    marco,
    soloCara = false,
    color,
  }: Omit<De<'vano'>, 'tipo' | 'en'>,
  { carpinteria, piedra }: Colores,
): void {
  const hoja = color ?? carpinteria;
  const lados = ladosDelArco(forma, ancho);
  const hueco = trazarVano(forma, ancho, alto, lados);
  if (!marco) {
    const atras = soloCara ? VUELO_VANO : 0;
    ponerTrazo(malla, tramo, [centro, base], hueco, [atras, VUELO_VANO], hoja);
    return;
  }
  const { ancho: grosor, color: tono = piedra } = marco;
  const borde = trazarVano(forma, ancho + grosor * 2, alto + grosor, lados);
  if (soloCara) {
    const plano = [VUELO_MARCO_PLANO, VUELO_MARCO_PLANO] as const;
    ponerTrazo(malla, tramo, [centro, base], borde, plano, tono);
    ponerTrazo(malla, tramo, [centro, base], hueco, [VUELO_VANO, VUELO_VANO], hoja);
    return;
  }
  // El vano sigue por debajo del marco: así no queda una rendija entre los dos.
  ponerTrazo(malla, tramo, [centro, base], borde, [VUELO_VANO, VUELO_VANO], hoja);
  ponerAro(malla, tramo, [centro, base], hueco, borde, grosor, VUELO_MARCO, tono);
}

/** Un vano hundido o abierto: el marco, los costados y lo que haya al fondo. El muro ya trae el hueco. */
function ponerHueco(
  malla: Malla,
  tramo: Tramo,
  { vano, centro, borde }: Hueco,
  estilo: Estilo,
  hojas?: HojaPuesta[],
): void {
  const {
    ancho,
    base,
    alto,
    forma = 'recto',
    fondo = GROSOR_MURO,
    marco,
    color,
    dentro = [],
  } = vano;
  const { muro, piedra, carpinteria, suelo, superficies } = estilo.colores;
  const { u } = tramo;
  // El andén sigue por dentro del portal.
  const piso = superficies?.anden ?? suelo;
  const tono = marco ? (marco.color ?? piedra) : muro;
  if (marco) {
    const lados = ladosDelArco(forma, ancho);
    const hueco = trazarVano(forma, ancho, alto, lados);
    const afuera = trazarVano(forma, ancho + marco.ancho * 2, alto + marco.ancho, lados);
    ponerAro(malla, tramo, [centro, base], hueco, afuera, marco.ancho, VUELO_MARCO, tono);
  }
  const frente = marco ? VUELO_MARCO : 0;
  for (const [a, b] of ladosDe(borde)) {
    const enElPiso = a.z <= 0 && b.z <= 0;
    const abajo = Math.max(a.z, b.z) < base + 0.001;
    const alza = enElPiso ? SOBRE_EL_SUELO : marco && abajo ? SOBRE_LA_GRADA : 0;
    const p = ({ x, z }: typeof a, d: number) => ubicar(tramo, x, z + alza, d);
    const adentro: Vector = [u.x * (a.z - b.z), b.x - a.x, u.z * (a.z - b.z)];
    malla.cuadro(
      p(a, -fondo),
      p(a, frente),
      p(b, frente),
      p(b, -fondo),
      adentro,
      enElPiso ? piso : tono,
    );
  }

  const inicio = centro - ancho / 2;
  const [x, , z] = ubicar(tramo, inicio, 0, -fondo);
  const atras: Tramo = { ...tramo, origen: { x, z }, largo: ancho };
  if (!vano.abierto) {
    const pared = borde.map((punto) => ({ x: punto.x - inicio, z: punto.z }));
    const desde = malla.posiciones.length / 3;
    ponerPared(malla, atras, pared, huecosDe(atras, dentro), color ?? carpinteria);
    anotarHoja(hojas, malla, desde, atras, ancho / 2, vano);
  }
  ponerDetalles(malla, atras, dentro, [], estilo, hojas);
}

function ponerRelieve(
  malla: Malla,
  tramo: Tramo,
  { lados: [s0, s1], puntas }: Pedazo,
  { base, alto, vuelo, borde, denticulos, color }: De<'relieve'>,
  { muro }: Colores,
): void {
  const tono = color ?? muro;
  if (borde) {
    const centro = (s0 + s1) / 2;
    const [ancho, fondo] = [s1 - s0 - borde * 2, base > 0 ? base + borde : 0];
    const hueco = trazarVano('recto', ancho, base + alto - borde - fondo);
    const afuera = trazarVano('recto', s1 - s0, base + alto - fondo);
    ponerAro(malla, tramo, [centro, fondo], hueco, afuera, borde, vuelo, tono);
  } else {
    const alturas = [base, base + alto] as const;
    ponerCaja(malla, tramo, [s0, s1], alturas, [0, vuelo], tono, { abajo: base > 0, puntas });
  }
  if (!denticulos) return;
  const cantidad = Math.floor((s1 - s0) / DIENTE.cada);
  for (let i = 0; i < cantidad; i++) {
    const s = s0 + ((i + 0.5) / cantidad) * (s1 - s0);
    const lados = [s - DIENTE.ancho / 2, s + DIENTE.ancho / 2] as const;
    const alturas = [base - DIENTE.alto, base] as const;
    ponerCaja(malla, tramo, lados, alturas, [0, vuelo * 0.6], tono, { arriba: false });
  }
}

function ponerRemate(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, puntos, vuelo, fondo = FONDO_SILUETA, soloCara = false, color }: De<'silueta'>,
  { muro }: Colores,
): void {
  const atras = soloCara ? vuelo : -fondo;
  const dorso = !soloCara && fondo > 0;
  ponerTrazo(malla, tramo, [centro, base], puntos, [atras, vuelo], color ?? muro, dorso);
}

function ponerTorneado(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, separacion, perfil, color }: De<'torneado'>,
): void {
  const [x, , z] = ubicar(tramo, centro, 0, separacion);
  const alturas = perfil.map(([radio, alto]) => [radio, base + alto] as const);
  malla.revolucion([x, 0, z], alturas, LADOS_TORNEADO, color, { suave: true });
}

/** Base y capitel más anchos que el pilar. */
function ponerPilar(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { ancho, base, alto, pedestal = 0, separacion }: De<'columna'>,
  { piedra }: Colores,
): void {
  const { u } = tramo;
  const [x, , z] = ubicar(tramo, centro, 0, separacion);
  // Un giro de cuatro lados es un cuadrado: el radio llega a la esquina.
  const esquina = ancho / Math.SQRT2;
  const [pie, tope] = [base + pedestal, base + alto];
  const capitel = tope - ancho * 0.4;
  const perfil: (readonly [number, number])[] = [
    [esquina, pie],
    [esquina, capitel],
    [esquina * 1.37, capitel],
    [esquina * 1.37, tope],
  ];
  if (pedestal > 0) perfil.unshift([esquina * 1.3, base], [esquina * 1.3, pie]);
  const inicio = Math.atan2(u.z, u.x) + Math.PI / 4;
  malla.revolucion([x, 0, z], perfil, 4, piedra, { inicio });
}

/** Las proporciones son las de una columna toscana. */
function ponerColumna(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  columna: De<'columna'>,
  colores: Colores,
): void {
  if (columna.forma === 'cuadrada') {
    ponerPilar(malla, tramo, centro, columna, colores);
    return;
  }
  const { ancho, base, alto, pedestal = 0, separacion } = columna;
  const { muro, piedra } = colores;
  const radio = ancho / 2;
  const cuello = radio * 0.87;
  const pie = base + pedestal;
  const tope = base + alto;
  const { u } = tramo;
  const [x, , z] = ubicar(tramo, centro, 0, separacion);
  const entera = separacion > 0;
  const giro = {
    suave: true,
    // Media columna: de un lado del muro al otro, pasando por la calle.
    inicio: entera ? 0 : Math.atan2(-u.z, -u.x),
    vuelta: entera ? 1 : 0.5,
  };
  const girar = (perfil: readonly (readonly [number, number])[], color: number) =>
    malla.revolucion([x, 0, z], perfil, entera ? 9 : 4, color, giro);
  const bloque = (mitad: number, alturas: Rango, abajo = true) =>
    ponerCaja(
      malla,
      tramo,
      [centro - mitad, centro + mitad],
      alturas,
      [Math.max(separacion - mitad, 0), separacion + mitad],
      muro,
      { abajo },
    );

  if (pedestal > 0) bloque(radio * 1.5, [base, pie], base > 0);
  const [finDelPie, anillo, capitel] = [
    pie + ancho * 0.24,
    tope - ancho * 0.76,
    tope - ancho * 0.6,
  ];
  const abaco = tope - ancho * 0.22;
  girar(
    [
      [radio * 1.25, pie],
      [radio, finDelPie],
    ],
    piedra,
  );
  girar(
    [
      [radio, finDelPie],
      [cuello, anillo],
    ],
    muro,
  );
  girar(
    [
      [cuello, anillo],
      [radio, capitel],
    ],
    piedra,
  );
  girar(
    [
      [radio, capitel],
      [radio * 1.2, abaco],
    ],
    muro,
  );
  bloque(radio * 1.25, [abaco, tope]);
}

/** Del uno al doce, con el cuatro de cuatro palos, como en los relojes de torre. */
const ROMANOS = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** Los palos de cada letra, de adentro hacia afuera, y lo que ocupa. En partes del radio. */
const LETRAS: Readonly<Record<string, { ancho: number; palos: readonly Rango[] }>> = {
  I: { ancho: 0.075, palos: [[0, 0]] },
  V: {
    ancho: 0.15,
    palos: [
      [0, -0.05],
      [0, 0.05],
    ],
  },
  X: {
    ancho: 0.15,
    palos: [
      [0.05, -0.05],
      [-0.05, 0.05],
    ],
  },
};

/** La esfera, sin agujas: esas giran y van en `manecillas.ts`. Los números van con la cabeza hacia afuera. */
function ponerReloj(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, radio, agujas }: De<'reloj'>,
  { hierro, muro }: Colores,
): void {
  const { n } = tramo;
  const cara: Vector = [n.x, 0, n.z];
  const disco = (parte: number, fuera: number, lados: number, color: number) =>
    ponerAbanico(malla, tramo, centro, base, radio * parte, fuera, Math.PI * 2, lados, color);
  disco(1.07, 0.12, 24, hierro);
  disco(1, 0.14, 24, muro);
  disco(0.55, 0.15, 16, hierro);
  disco(0.53, 0.16, 16, muro);
  /** Un palo entre dos radios. El ángulo cero son las 12 y crece como las agujas; `lados`, igual. */
  const palo = (angulo: number, [r0, r1]: Rango, [l0, l1]: Rango, mitad: number, fuera: number) => {
    const p = (r: number, lado: number) =>
      ubicar(
        tramo,
        centro - (Math.sin(angulo) * r + Math.cos(angulo) * lado) * radio,
        base + (Math.cos(angulo) * r - Math.sin(angulo) * lado) * radio,
        fuera,
      );
    malla.cuadro(
      p(r0, l0 - mitad),
      p(r1, l1 - mitad),
      p(r1, l1 + mitad),
      p(r0, l0 + mitad),
      cara,
      hierro,
    );
  };
  for (const [i, romano] of ROMANOS.entries()) {
    const angulo = ((i + 1) / 12) * Math.PI * 2;
    const letras = [...romano].flatMap((letra) => LETRAS[letra] ?? []);
    let lado = -letras.reduce((suma, { ancho }) => suma + ancho, 0) / 2;
    for (const { ancho, palos } of letras) {
      lado += ancho / 2;
      for (const [adentro, afuera] of palos) {
        palo(angulo, [0.66, 0.94], [lado + adentro, lado + afuera], 0.018, 0.16);
      }
      lado += ancho / 2;
    }
  }
  if (agujas !== 1) return;
  for (let i = 0; i < 12; i++) {
    palo(((i + 0.5) / 12) * Math.PI * 2, [0.58, 0.63], [0, 0], 0.025, 0.16);
  }
}
