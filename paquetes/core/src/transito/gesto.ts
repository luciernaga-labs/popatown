// Que la carrocería se mueva aparte de las llantas, después de las reglas, es idea de Bogotown.

/** Lo que se le nota a un vehículo al andar. Solo es para dibujar: las reglas no lo miran. */
export interface Gesto {
  /** Radianes que han rodado las llantas. */
  readonly giro: number;
  /** Radianes que están torcidas las de adelante, positivos a la derecha. */
  readonly timon: number;
  /** Radianes que baja la trompa, y que se va la parte de arriba hacia la derecha. */
  readonly cabeceo: number;
  readonly recuesto: number;
  readonly frena: boolean;
  /** Metros por segundo, y al cuadrado: hacia adelante y hacia la derecha, ya sin sacudidas. */
  readonly velocidad: number;
  readonly empuje: number;
  readonly lateral: number;
  /** Cuánto ha bajado el pie quien va en una moto: 1 es en el piso. */
  readonly pie: number;
}

/** Lo que hizo desde el cuadro anterior. Hacia atrás va en negativo. */
export interface Andado {
  readonly metros: number;
  readonly velocidad: number;
  readonly timon: number;
  readonly segundos: number;
}

export interface Chasis {
  readonly radio: number;
  /** Cuántas veces se repite el dibujo del rin en una vuelta. */
  readonly brazos: number;
  readonly entreEjes: number;
  /** Se inclina hacia adentro de la curva, como una moto. */
  readonly dosRuedas: boolean;
}

/** Qué parte de la separación entre dos brazos gira como mucho en un cuadro: con la mitad parecería ir al revés. */
const SIN_ENGANAR = 0.3;
/** Qué tan rápido se acomoda la carrocería. */
const SUAVE = 7;
/** Radianes por cada metro por segundo al cuadrado, y el tope: más, y la lata tocaría la llanta. */
const CABECEO = 0.0045;
const RECUESTO = 0.005;
const TOPE = 0.026;
/** Una moto se inclina casi lo que pide la física, sin llegar al piso. */
const DE_MOTO = 0.8;
const TOPE_DE_MOTO = 0.45;
/** Con buena velocidad un manubrio apenas se mueve: se exagera para que se vea, sin pasar de este tope. */
const SE_NOTA = 1.7;
const TOPE_DE_MANUBRIO = 0.5;
const GRAVEDAD = 9.81;
/** Metros por segundo al cuadrado que prenden el stop y que lo apagan. Con uno solo parpadearía. */
const PRENDE = -1.1;
const APAGA = -0.4;
/** Metros por segundo. Quieto se queda pisando el freno. */
const QUIETO = 0.15;
/** Metros por segundo. Más despacio, o hacia atrás, una moto se ayuda con el pie. */
const CON_EL_PIE = 0.7;

export const enReposo = (velocidad = 0): Gesto => ({
  ...{ giro: 0, timon: 0, cabeceo: 0, recuesto: 0, empuje: 0, lateral: 0 },
  velocidad,
  frena: false,
  pie: velocidad < CON_EL_PIE ? 1 : 0,
});

/** Un número que no pasa del tope hacia ningún lado. */
export const entre = (valor: number, tope: number) => Math.min(Math.max(valor, -tope), tope);

/** Metros por segundo al cuadrado que lo empujan en la curva, positivos si dobla a la derecha. */
export const haciaElLado = (velocidad: number, timon: number, entreEjes: number) =>
  (velocidad ** 2 * Math.tan(timon)) / entreEjes;

/** Radianes que se acuesta una moto hacia adentro de la curva. */
export const acostarse = (lateral: number) =>
  entre(Math.atan(lateral / GRAVEDAD) * DE_MOTO, TOPE_DE_MOTO);

export function gesticular(
  antes: Gesto,
  { metros, velocidad, timon, segundos }: Andado,
  { radio, brazos, entreEjes, dosRuedas }: Chasis,
): Gesto {
  if (segundos <= 0) return antes;
  const parte = Math.min(1, segundos * SUAVE);
  const hacia = (desde: number, hasta: number) => desde + (hasta - desde) * parte;
  const empuje = hacia(antes.empuje, (velocidad - antes.velocidad) / segundos);
  const lateral = hacia(antes.lateral, haciaElLado(velocidad, timon, entreEjes));
  const tope = (SIN_ENGANAR * Math.PI * 2) / brazos;
  const quieto = Math.abs(velocidad) < QUIETO;
  // Al dar reversa, frenar empuja hacia adelante.
  const pierde = empuje * (velocidad < 0 ? -1 : 1);
  return {
    giro: (antes.giro + entre(metros / radio, tope)) % (Math.PI * 2),
    // Sin sacudidas: en las esquinas la calle se quiebra de un metro a otro.
    timon: hacia(antes.timon, dosRuedas ? entre(timon * SE_NOTA, TOPE_DE_MANUBRIO) : timon),
    cabeceo: dosRuedas ? 0 : entre(-empuje * CABECEO, TOPE),
    recuesto: dosRuedas ? acostarse(lateral) : entre(-lateral * RECUESTO, TOPE),
    frena: quieto || pierde < (antes.frena ? APAGA : PRENDE),
    velocidad,
    empuje,
    lateral,
    pie: hacia(antes.pie, dosRuedas && velocidad < CON_EL_PIE ? 1 : 0),
  };
}
