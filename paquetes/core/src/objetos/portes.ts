import type { Azar } from '../azar/azar.ts';
import type { Arbol, Especie, Porte } from '../ciudad/contrato.ts';
import { cruz, sumar, type Vector } from '../malla/malla.ts';
import { aColor, type Color, mezclar, type Taller, unitario } from './follaje.ts';

interface Pedido {
  readonly taller: Taller;
  readonly medidas: Pick<Arbol, 'altura' | 'radioCopa' | 'alturaLibre' | 'radioTronco'>;
  readonly especie: Especie;
  readonly azar: Azar;
}

/** Gira de una rama a la siguiente como lo hacen las plantas: nunca quedan dos en fila. */
const ANGULO_AUREO = Math.PI * (3 - Math.sqrt(5));
const VUELTA = Math.PI * 2;
/** Cuánto se ensancha el tronco al llegar al piso. */
export const PIE = 1.45;
/** Metros desde el piso hasta donde puede bajar el musgo: así no le roza la cabeza a nadie. */
const LIBRE_DE_MUSGO = 2.6;

const { cos, sin, sqrt, max, min, abs, PI } = Math;

export const PORTES: Readonly<Record<Porte, (pedido: Pedido) => void>> = {
  columnar,
  domo,
  candelabro,
  palma,
  frondoso,
};

/** Pisos de ramas planas alrededor de un tronco recto, como un pino de Navidad alto y angosto. */
function columnar({ taller, medidas, especie, azar }: Pedido): void {
  const { altura, radioCopa, alturaLibre, radioTronco } = medidas;
  const { tronco, oscuro, claro } = coloresDe(especie);
  taller.tubo(
    [
      [[0, 0, 0], radioTronco * PIE],
      [[0, 0.9, 0], radioTronco],
      [[0, altura * 0.5, 0], radioTronco * 0.68],
      [[0, altura, 0], 0.04],
    ],
    8,
    mezclar(tronco, [0, 0, 0], 0.15),
    tronco,
  );
  const RAMAS = 6;
  const sesgo = azar() * VUELTA;
  const desparejo = 0.05 + 0.2 * azar();
  let giro = azar() * VUELTA;
  for (let y = alturaLibre; y < altura - 0.4; y += 0.95 * (0.85 + 0.3 * azar())) {
    const f = (y - alturaLibre) / (altura - alturaLibre);
    const punta = f > 0.55 ? 1 - ((f - 0.55) / 0.45) ** 1.5 * 0.86 : 1;
    const radio = radioCopa * min(1, 0.72 + 1.4 * f) * punta;
    giro += 0.55;
    for (let k = 0; k < RAMAS; k++) {
      const angulo = giro + (k / RAMAS) * VUELTA + (azar() - 0.5) * 0.35;
      const largo =
        radio * (0.72 + 0.32 * azar()) * (1 - desparejo + desparejo * cos(angulo - sesgo));
      // Las ramas viejas de abajo cuelgan y las de arriba suben.
      if (azar() > 0.09) pluma(taller, y, angulo, largo, 0.22 - 0.35 * f, azar, oscuro, claro);
    }
  }
}

/** Una rama plana con dedos a los lados y la punta hacia arriba. */
function pluma(
  taller: Taller,
  y: number,
  angulo: number,
  largo: number,
  caida: number,
  azar: Azar,
  oscuro: Color,
  claro: Color,
): void {
  const { afuera, lado } = rumbos(angulo);
  const eje = (t: number): Vector =>
    sumar([0, y - caida * largo * t + 0.28 * largo * t * t, 0], afuera, largo * t);
  const normal = unitario([afuera[0] * 0.5, 1, afuera[2] * 0.5]);
  const base = eje(0.12);
  const ancho = 0.12 * largo;
  taller.hoja(eje(0.5), normal, [
    sumar(base, lado, ancho),
    sumar(base, lado, -ancho),
    eje(1),
    oscuro,
  ]);
  const DEDOS = 5;
  for (let i = 0; i < DEDOS; i++) {
    for (const signo of [-1, 1]) {
      const t = 0.22 + (0.72 * (i + azar() * 0.5)) / DEDOS;
      const abre = 0.36 * largo * (0.55 + 0.45 * sin(PI * min(1, t * 1.05)));
      const [a, b] = [eje(t), eje(min(1, t + 0.9 / DEDOS))];
      const alto = 0.1 * largo * (azar() - 0.2);
      const punta = sumar(
        sumar(sumar(b, lado, signo * abre), afuera, abre * 0.75),
        [0, 1, 0],
        alto,
      );
      const color = mezclar(oscuro, claro, 0.25 + 0.75 * t * (0.7 + 0.3 * azar()));
      taller.hoja(mitad(a, punta), normal, [a, b, punta, color]);
    }
  }
}

/** Copa cerrada en forma de domo, con penachos de hojas angostas que cuelgan de cada rama. */
function domo({ taller, medidas, especie, azar }: Pedido): void {
  const { altura, radioCopa, alturaLibre, radioTronco } = medidas;
  const { tronco, oscuro, claro } = coloresDe(especie);
  taller.tubo(
    [
      [[0, 0, 0], radioTronco * PIE],
      [[0, 0.9, 0], radioTronco],
      [[0, altura * 0.5, 0], radioTronco * 0.8],
      [[0, altura, 0], 0.06],
    ],
    8,
    tronco,
  );
  const RAMAS = 150;
  const HOJAS = 17;
  for (let i = 0; i < RAMAS; i++) {
    const f = (i + 0.5) / RAMAS;
    const y = alturaLibre + (altura - alturaLibre) * f;
    const perfil =
      f < 0.6
        ? 0.72 + 0.28 * sin(((f / 0.6) * PI) / 2)
        : sqrt(max(0.02, 1 - ((f - 0.6) / 0.4) ** 2));
    const largo = radioCopa * perfil * 0.85;
    const { afuera, lado } = rumbos(i * ANGULO_AUREO);
    const codo = sumar([0, y, 0], afuera, largo * 0.75);
    // Las ramas de abajo cuelgan, pero dejan ver y pasar por debajo.
    const punta = sumar([0, y - 1.3 * (1 - f) ** 2, 0], afuera, largo);
    taller.hoja(
      mitad([0, y, 0], codo),
      [0, 1, 0],
      [sumar([0, y + 0.3, 0], lado, 0.12), sumar([0, y + 0.3, 0], lado, -0.12), codo, oscuro],
    );
    const normal = unitario([afuera[0], 0.7 + f, afuera[2]]);
    for (let k = 0; k < HOJAS; k++) {
      // Nacen a lo largo de la rama y se abren hacia los lados, más cortas hacia la punta del árbol.
      const t = 0.1 + (0.9 * (k + azar())) / HOJAS;
      const nace = sumar(codo, sumar(punta, codo, -1), t);
      const abre = (azar() - 0.5) * 2;
      const hacia = unitario(
        sumar(
          sumar([0, -(0.35 + 0.75 * azar()) * (1 - f * 0.8), 0], afuera, 0.25 + 0.55 * t),
          lado,
          abre,
        ),
      );
      const extremo = sumar(nace, hacia, 0.2 * radioCopa * (0.7 + 0.5 * azar()));
      const grueso = unitario(cruz(hacia, [afuera[0], 0.4, afuera[2]]));
      const color = mezclar(oscuro, claro, 0.2 + 0.8 * azar() * (0.4 + 0.6 * f));
      taller.hoja(mitad(nace, extremo), normal, [
        sumar(nace, grueso, 0.13),
        sumar(nace, grueso, -0.13),
        extremo,
        color,
      ]);
    }
  }
}

/** Tronco largo y limpio con brazos que suben y un pompón de púas en cada punta. */
function candelabro({ taller, medidas, especie, azar }: Pedido): void {
  const { altura, radioCopa, alturaLibre, radioTronco } = medidas;
  const { tronco, oscuro, claro } = coloresDe(especie);
  taller.tubo(
    [
      [[0, 0, 0], radioTronco * PIE],
      [[0, 0.9, 0], radioTronco],
      [[0, altura - 0.8, 0], radioTronco * 0.45],
    ],
    7,
    tronco,
  );
  const PISOS = 4;
  const PUAS = 20;
  for (let piso = 0; piso < PISOS; piso++) {
    const y = alturaLibre + ((altura - alturaLibre) * 0.88 * piso) / (PISOS - 1);
    const brazos = piso === PISOS - 1 ? 5 : 6;
    for (let k = 0; k < brazos; k++) {
      const { afuera } = rumbos((k / brazos) * VUELTA + piso + azar() * 0.4);
      const largo = radioCopa * (0.9 - 0.12 * piso) * (0.8 + 0.25 * azar());
      const en = (t: number, sube: number) => sumar([0, y + sube * largo, 0], afuera, largo * t);
      taller.tubo(
        [
          [[0, y, 0], 0.09],
          [en(0.7, 0.02), 0.07],
          [en(1, 0.32), 0.04],
        ],
        3,
        tronco,
      );
      for (const [centro, radio] of [
        [en(1, 0.32), 1.15],
        [en(0.62, 0.1), 0.8],
      ] as const) {
        for (let j = 0; j < PUAS; j++) {
          const normal = haciaCualquierLado(azar);
          const ancho = sumar([0, 0, 0], unitario(cruz(normal, [0.3, 1, 0.2])), 0.24 * radio);
          const color = mezclar(oscuro, claro, 0.3 + 0.7 * max(0, normal[1]));
          taller.hoja(sumar(centro, normal, radio * 0.4), normal, [
            sumar(centro, ancho),
            sumar(centro, ancho, -1),
            sumar(centro, normal, radio),
            color,
          ]);
        }
      }
    }
  }
}

function haciaCualquierLado(azar: Azar): Vector {
  const angulo = azar() * VUELTA;
  const sube = -0.35 + 1.5 * azar();
  return [cos(angulo) * cos(sube), sin(sube), sin(angulo) * cos(sube)];
}

/** Fuste sin ramas, un capitel verde y una corona de hojas que se arquean. */
function palma({ taller, medidas, especie, azar }: Pedido): void {
  const { altura, radioCopa, alturaLibre, radioTronco } = medidas;
  const { tronco, oscuro, claro } = coloresDe(especie);
  const { afuera: inclinada } = rumbos(azar() * VUELTA);
  const curva = altura * 0.04 * azar();
  const fuste = (t: number) => sumar([0, alturaLibre * t, 0], inclinada, curva * t * t);
  taller.tubo(
    [
      [fuste(0), radioTronco * PIE],
      [fuste(0.04), radioTronco * 1.1],
      [fuste(0.5), radioTronco],
      [fuste(1), radioTronco * 0.75],
    ],
    8,
    mezclar(tronco, [0, 0, 0], 0.15),
    tronco,
  );
  const capitel = min(1.2, (altura - alturaLibre) * 0.4);
  const corona = sumar(fuste(1), [0, capitel, 0]);
  taller.tubo(
    [
      [fuste(1), radioTronco * 0.95],
      [corona, radioTronco * 0.45],
    ],
    7,
    claro,
  );
  const HOJAS = 13;
  const TRAMOS = 7;
  for (let i = 0; i < HOJAS; i++) {
    const { afuera, lado } = rumbos(i * ANGULO_AUREO + azar() * 0.3);
    const sube = 1.25 - (1.55 * i) / HOJAS;
    const largo = radioCopa * 1.12;
    const en = (t: number) =>
      sumar(
        sumar(corona, afuera, largo * t * cos(sube * (1 - 0.4 * t))),
        [0, 1, 0],
        largo * (t * sin(sube) - 0.62 * t * t),
      );
    for (let k = 0; k < TRAMOS; k++) {
      const t0 = 0.12 + (0.88 * k) / TRAMOS;
      const t1 = min(1, t0 + 0.8 / TRAMOS);
      const ancho = largo * 0.24 * sin(PI * (0.18 + 0.75 * t0));
      for (const signo of [-1, 1]) {
        const punta = sumar(
          sumar(en(min(1, t1 + 0.1)), lado, signo * ancho),
          [0, 1, 0],
          -ancho * 0.75,
        );
        const color = mezclar(oscuro, claro, 0.25 + 0.6 * (1 - i / HOJAS) + 0.15 * azar());
        const normal = unitario(sumar([0, 1, 0], lado, signo * 0.5));
        taller.hoja(mitad(en(t0), punta), normal, [en(t0), en(t1), punta, color]);
      }
    }
  }
}

/** Árbol de hoja ancha: ramas que se ven y una nube de hojas en cada una, con cielo entre ellas. */
function frondoso({ taller, medidas, especie, azar }: Pedido): void {
  const { altura, radioCopa, alturaLibre, radioTronco } = medidas;
  const { densidad = 1, torcido = 0, musgo } = especie;
  const { tronco, oscuro, claro } = coloresDe(especie);
  const alto = altura - alturaLibre;
  const cruce = alturaLibre * 0.9;
  const fase = azar() * VUELTA;
  const desvio = radioTronco * (0.25 + 0.4 * torcido);
  taller.tubo(
    [0, 0.12, 0.4, 0.7, 1].map((t) => {
      const giro = fase + t * (2 + 3 * torcido);
      // En la punta vuelve al eje, que es de donde salen las ramas.
      const lejos = desvio * sin(PI * t);
      const radio = radioTronco * (t === 0 ? PIE : 1.05 - 0.2 * t);
      return [[lejos * sin(giro), cruce * t, lejos * cos(giro)], radio];
    }),
    8,
    tronco,
  );

  const NUBES = 14;
  // Un árbol chico no necesita tantas hojas para verse lleno.
  const hojas = Math.round((radioCopa > 3.5 ? 85 : 50) * densidad);
  const tamano = 0.054 * radioCopa;
  const medio: Vector = [0, alturaLibre + alto * 0.52, 0];
  const sesgo = azar() * VUELTA;
  const onda = azar() * VUELTA;
  for (let i = 0; i < NUBES; i++) {
    const f = (i + 0.5) / NUBES;
    const angulo = i * ANGULO_AUREO + azar() * 0.9;
    const hombro = 1 + 0.26 * cos(angulo - sesgo) + 0.16 * sin(2 * angulo + onda);
    const perfil = sqrt(max(0.06, 1 - ((f - 0.36) / 0.68) ** 2));
    const lejos = radioCopa * 0.7 * perfil * (0.62 + 0.45 * azar()) * hombro;
    const y = alturaLibre + alto * (0.16 + 0.64 * f * (0.8 + 0.2 * hombro) + 0.12 * (azar() - 0.5));
    const nube: Vector = [cos(angulo) * lejos, y, sin(angulo) * lejos];
    const radio = radioCopa * (0.26 + 0.2 * azar());

    const nace: Vector = [0, cruce * 0.96, 0];
    taller.tubo(
      [
        [nace, radioTronco * 0.55],
        [sumar(mitad(nace, nube), [0, 1, 0], -0.05 * alto), radioTronco * 0.3],
        [nube, 0.05],
      ],
      3,
      tronco,
    );
    for (let j = 0; j < hojas; j++) {
      // Una de cada tres va adentro, grande y oscura: da fondo sin que se vea una bola.
      const adentro = j % 3 === 0;
      const sube = 1 - (2 * (j + 0.5)) / hojas;
      const abre = sqrt(1 - sube * sube);
      const direccion: Vector = [cos(j * ANGULO_AUREO) * abre, sube, sin(j * ANGULO_AUREO) * abre];
      const centro = sumar(
        nube,
        direccion,
        radio * (adentro ? 0.35 + 0.3 * azar() : 0.78 + 0.4 * azar()),
      );
      const normal = unitario(sumar(unitario(sumar(centro, medio, -1)), direccion, 0.7));
      const largo = unitario([azar() - 0.5, (azar() - 0.65) * 0.9, azar() - 0.5]);
      const cara: Vector = [azar() - 0.5, azar(), azar() - 0.5];
      const ancho = unitario(cruz(largo, sumar(direccion, cara, 0.9)));
      const medida = tamano * (adentro ? 1.9 : 1);
      // Abajo y adentro es más oscuro: hace de sombra sin costar nada.
      const luz = min(
        1,
        max(
          0,
          0.36 +
            0.4 * normal[1] +
            0.25 * (azar() - 0.3) +
            (0.22 * (centro[1] - alturaLibre)) / alto,
        ),
      );
      const color = mezclar(oscuro, claro, adentro ? luz * 0.35 : luz);
      const [a, b] = [sumar(centro, largo, -medida * 1.5), sumar(centro, largo, medida * 1.5)];
      taller.hoja(
        centro,
        normal,
        [a, sumar(centro, ancho, medida * 0.8), b, color],
        [a, b, sumar(centro, ancho, -medida * 0.8), mezclar(color, oscuro, 0.18)],
      );
    }
    if (musgo !== undefined) ponerMusgo(taller, nube, radio, aColor(musgo), azar);
  }
}

/** Barbas de musgo que cuelgan por debajo de una nube de hojas: mechones de tiras angostas y desiguales. */
function ponerMusgo(taller: Taller, nube: Vector, radio: number, color: Color, azar: Azar): void {
  const MECHONES = 8;
  const TIRAS = 6;
  const sombra = mezclar(color, [0, 0, 0], 0.4);
  for (let i = 0; i < MECHONES; i++) {
    const { afuera, lado } = rumbos(i * ANGULO_AUREO + azar());
    const lejos = 0.25 + 0.75 * azar();
    const baja = -0.68 * sqrt(1 - lejos ** 2);
    const nace = sumar(nube, [afuera[0] * lejos, baja, afuera[2] * lejos], radio);
    // Casi todos son cortos y unos pocos muy largos.
    const largo = 1.2 + 3.4 * azar() ** 2;
    for (let k = 0; k < TIRAS; k++) {
      // La del medio es la más larga; nacen a alturas distintas para que no parezcan un peine.
      const aUnLado = azar() - 0.5;
      const desorden: Vector = [0.35 * (azar() - 0.5), 0.5 * azar(), 0.35 * (azar() - 0.5)];
      const arriba = sumar(sumar(nace, lado, aUnLado * 0.8), desorden);
      const cuelga = min(
        largo * (1 - 1.3 * abs(aUnLado)) * (0.5 + 0.5 * azar()),
        arriba[1] - LIBRE_DE_MUSGO,
      );
      const ancho = 0.035 + 0.055 * azar();
      const tono = mezclar(color, sombra, azar());
      if (cuelga <= 0) continue;
      const abajo = sumar(arriba, [0, 1, 0], -cuelga);
      taller.hoja(mitad(arriba, abajo), unitario([afuera[0], 0.5, afuera[2]]), [
        sumar(arriba, lado, ancho),
        sumar(arriba, lado, -ancho),
        abajo,
        tono,
      ]);
    }
  }
}

const rumbos = (angulo: number): { afuera: Vector; lado: Vector } => ({
  afuera: [cos(angulo), 0, sin(angulo)],
  lado: [-sin(angulo), 0, cos(angulo)],
});

const mitad = (a: Vector, b: Vector): Vector => mezclar(a, b, 0.5);

const coloresDe = ({ colores: { tronco, hojas } }: Especie) => ({
  tronco: aColor(tronco),
  oscuro: aColor(hojas[0]),
  claro: aColor(hojas[1]),
});
