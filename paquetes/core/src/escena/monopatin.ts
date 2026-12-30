import { Group, Mesh } from 'three';
import { bajadaAPie } from '../camara/lente.ts';
import type { Medida, Pieza } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { agregar } from './programa.ts';

export interface MonopatinEnEscena {
  readonly grupo: Group;
  /** `ojos` es la altura desde donde se mira; `dobla`, cuánto gira el manubrio, en radianes a la derecha. */
  poner(en: Punto, ojos: number, rumbo: number, dobla: number): void;
  /** Lo acomoda a la forma de la pantalla. */
  ajustar(aspecto: number): void;
}

const GRAFITO = 0x34383c;
const NEGRO = 0x1d1f21;
const METAL = 0xa9adb0;
const TEJA = 0xa9502f;
const PIEL = 0xb27e5b;
const TELA = 0x4d6378;

/**
 * Todo en metros, con el frente hacia -z, el pie en la tabla y los ojos encima del origen. El manubrio va
 * más alto y más adelante que uno de verdad: en su sitio real no se vería sin agachar la mirada.
 */
const TUBO_DE_DIRECCION = 0.62;
const MANUBRIO = { y: 1.24, z: -0.74, ancho: 0.24 };
/** Dónde se ve el manubrio, del centro de la pantalla al borde de abajo. */
const EN_LA_PANTALLA = 0.72;
const PUNO = { x: 0.185, y: MANUBRIO.y, z: MANUBRIO.z };

const TABLA: readonly Pieza[] = [
  { forma: 'caja', centro: [0, -0.02, 0.05], medidas: [0.17, 0.05, 1], color: GRAFITO },
  { forma: 'caja', centro: [0, 0.008, 0.05], medidas: [0.14, 0.008, 0.86], color: NEGRO },
  // El cuello, de la tabla al tubo de la dirección.
  {
    forma: 'tubo',
    puntos: [
      [[0, -0.02, -0.42], 0.035],
      [[0, 0.1, -TUBO_DE_DIRECCION + 0.02], 0.032],
    ],
    lados: 8,
    color: GRAFITO,
  },
  rueda(0.62),
];

/** Lo que dobla, con el tubo de la dirección en x = z = 0. */
const DIRECCION: readonly Pieza[] = [
  {
    forma: 'tubo',
    puntos: [
      [[0, -0.02, 0], 0.03],
      [[0, MANUBRIO.y, MANUBRIO.z + TUBO_DE_DIRECCION], 0.021],
    ],
    lados: 8,
    color: GRAFITO,
  },
  rueda(-0.03),
  {
    forma: 'tubo',
    puntos: [
      [enLaDireccion([-MANUBRIO.ancho, MANUBRIO.y, MANUBRIO.z + 0.02]), 0.013],
      [enLaDireccion([-0.1, MANUBRIO.y, MANUBRIO.z]), 0.013],
      [enLaDireccion([0.1, MANUBRIO.y, MANUBRIO.z]), 0.013],
      [enLaDireccion([MANUBRIO.ancho, MANUBRIO.y, MANUBRIO.z + 0.02]), 0.013],
    ],
    lados: 8,
    color: METAL,
  },
  {
    forma: 'caja',
    centro: enLaDireccion([0, MANUBRIO.y + 0.012, MANUBRIO.z + 0.005]),
    medidas: [0.075, 0.03, 0.055],
    tapa: [0.06, 0.045],
    color: NEGRO,
  },
  {
    forma: 'caja',
    centro: enLaDireccion([0, MANUBRIO.y + 0.029, MANUBRIO.z + 0.005]),
    medidas: [0.035, 0.004, 0.022],
    color: TEJA,
  },
  ...([-1, 1] as const).flatMap(manoDe),
];

function enLaDireccion([x, y, z]: Medida): Medida {
  return [x, y, z + TUBO_DE_DIRECCION];
}

function rueda(z: number): Pieza {
  return {
    forma: 'tubo',
    puntos: [
      [[-0.024, -0.05, z], 0.01],
      [[-0.022, -0.05, z], 0.095],
      [[0.022, -0.05, z], 0.095],
      [[0.024, -0.05, z], 0.01],
    ],
    lados: 16,
    color: NEGRO,
  };
}

/** El puño, los dedos que lo agarran, el pulgar y el brazo con su manga hasta el hombro. */
function manoDe(lado: -1 | 1): Pieza[] {
  const { x, y, z } = PUNO;
  const en = (dx: number, dy: number, dz: number): Medida =>
    enLaDireccion([lado * (x + dx), y + dy, z + dz]);
  const dedos = [-0.032, -0.011, 0.011, 0.031].map(
    (dx, i): Pieza => ({
      forma: 'tubo',
      puntos: [
        [en(dx, 0.017, 0.022), 0.0115],
        [en(dx, 0.021, -0.008), 0.0115],
        [en(dx, 0.004, i === 3 ? -0.022 : -0.026), 0.0105],
        [en(dx, -0.016, -0.014), 0.009],
      ],
      lados: 6,
      redondo: true,
      color: PIEL,
    }),
  );
  return [
    {
      forma: 'tubo',
      puntos: [
        [en(-0.05, 0, 0), 0.018],
        [en(0.07, 0, 0.012), 0.018],
      ],
      lados: 8,
      redondo: true,
      color: NEGRO,
    },
    ...dedos,
    {
      forma: 'tubo',
      puntos: [
        [en(-0.02, 0.008, 0.05), 0.013],
        [en(-0.046, 0.002, 0.026), 0.0115],
        [en(-0.05, -0.012, 0.004), 0.01],
      ],
      lados: 6,
      redondo: true,
      color: PIEL,
    },
    {
      forma: 'tubo',
      puntos: [
        [en(0, 0.012, 0.024), 0.026],
        [en(0.002, 0.006, 0.055), 0.03],
        [en(0.008, -0.012, 0.1), 0.024],
        [en(0.014, -0.03, 0.14), 0.026],
      ],
      lados: 8,
      redondo: true,
      color: PIEL,
    },
    {
      forma: 'tubo',
      puntos: [
        [en(0.012, -0.024, 0.128), 0.034],
        [en(0.03, -0.08, 0.26), 0.042],
        [en(0.07, -0.2, 0.46), 0.05],
        [en(0.075, -0.16, 0.58), 0.056],
        [en(0.03, 0.02, 0.78), 0.064],
      ],
      lados: 10,
      redondo: true,
      color: TELA,
    },
  ];
}

/**
 * Parte de la profundidad que usa. El manubrio sale más adelante que el cuerpo, y junto a un muro quedaría
 * metido en él: así se compara como si estuviera a menos de 14 centímetros.
 */
const AL_FRENTE = 0.3;

/** El monopatín visto por quien va encima, en dos llamadas y sin sombra propia. */
export function crearMonopatin(): MonopatinEnEscena {
  const material = crearMaterial();
  material.onBeforeCompile = (programa) => {
    programa.vertexShader = agregar(programa.vertexShader, {
      project_vertex: `gl_Position.z = (gl_Position.z + gl_Position.w) * ${AL_FRENTE} - gl_Position.w;`,
    });
  };
  const crearParte = (piezas: readonly Pieza[]) => {
    const malla = new Mesh(aGeometria(armar(piezas)), material);
    malla.receiveShadow = true;
    return malla;
  };
  const tabla = crearParte(TABLA);
  const direccion = crearParte(DIRECCION);
  direccion.position.z = -TUBO_DE_DIRECCION;
  const grupo = new Group();
  grupo.add(tabla, direccion);
  let bajoLosOjos = 0;
  return {
    grupo,
    poner({ x, z }, ojos, rumbo, dobla) {
      grupo.position.set(x, ojos - bajoLosOjos, z);
      grupo.rotation.y = -rumbo;
      direccion.rotation.y = -dobla;
    },
    ajustar(aspecto) {
      // Una pantalla ancha abarca menos hacia abajo: en el mismo sitio quedaría contra el borde.
      bajoLosOjos = MANUBRIO.y - MANUBRIO.z * bajadaAPie(aspecto, EN_LA_PANTALLA);
    },
  };
}
