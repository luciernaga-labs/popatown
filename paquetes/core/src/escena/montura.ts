import { Box3, Group, Matrix4, Mesh, type Ray, Vector3 } from 'three';
import { bajadaAPie } from '../camara/lente.ts';
import type { Ciudad, Medida, Pieza, Tinte } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { armar } from '../objetos/modelo.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { MONOPATIN } from './monopatin.ts';
import { MOTO } from './moto.ts';
import type { Montura } from './paseo.ts';
import { agregar } from './programa.ts';

/**
 * Lo que ve al frente quien va encima. Todo en metros, con el frente hacia -z y los ojos encima del origen. El
 * manubrio va más alto y más adelante que uno de verdad: en su sitio real no se vería sin agachar la mirada.
 */
export interface PiezasDeMontura {
  /** Lo que no dobla. Las pintadas toman el color del vehículo. */
  readonly fijas: (pintura: number) => readonly Pieza[];
  /** Lo que dobla, con el tubo de la dirección en x = z = 0. */
  readonly doblan: (pintura: number) => readonly Pieza[];
  /** Metros de los ojos al tubo de la dirección. */
  readonly alTubo: number;
  /** Dónde queda su centro. `z` es negativa. */
  readonly manubrio: { readonly y: number; readonly z: number };
  /** Metros del centro a cada mano. */
  readonly puno: number;
}

export interface MonturaEnEscena {
  readonly grupo: Group;
  poner(en: Punto, montura: Montura): void;
  /** De qué color van las mangas y las manos. */
  vestir(tintes: Pick<Readonly<Record<Tinte, number>>, 'mangas' | 'piel'>): void;
  /** La acomoda a la forma de la pantalla. */
  ajustar(aspecto: number): void;
  /** Si ese rayo pasa por el manubrio. */
  tocan(rayo: Ray): boolean;
}

const PIEZAS: Readonly<Record<Montura['clase'], PiezasDeMontura>> = {
  moto: MOTO,
  monopatin: MONOPATIN,
};

const NEGRO = 0x1d1f21;
/** Si la ciudad no dice cómo se ve quien juega. */
const DE_ENTRADA = { piel: 0xb27e5b, mangas: 0x4d6378 };
/** Dónde se ve el manubrio, del centro de la pantalla al borde de abajo. */
const EN_LA_PANTALLA = 0.72;
/** Metros arriba y abajo del manubrio donde un toque cuenta. A lo ancho, solo entre las dos manos: en las puntas descansan los pulgares. */
const AL_TOCAR = 0.055;
const ENTRE_LAS_MANOS = 0.8;

/** El puño, los dedos que lo agarran, el pulgar y el brazo con su manga hasta el hombro. */
const manoDe = ([x, y, z]: Medida, { piel, mangas }: typeof DE_ENTRADA): Pieza[] => {
  const lado = Math.sign(x);
  const en = (dx: number, dy: number, dz: number): Medida => [x + lado * dx, y + dy, z + dz];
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
      color: piel,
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
      color: piel,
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
      color: piel,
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
      color: mangas,
    },
  ];
};

/**
 * Parte de la profundidad que usa. El manubrio sale más adelante que el cuerpo, y junto a un muro quedaría
 * metido en él: así se compara como si estuviera a menos de 14 centímetros.
 */
const AL_FRENTE = 0.3;

/** La moto o el monopatín visto por quien va encima, en dos llamadas y sin sombra propia. */
export function crearMontura(vehiculos: Ciudad['vehiculos'] = {}): MonturaEnEscena {
  const material = crearMaterial();
  material.onBeforeCompile = (programa) => {
    programa.vertexShader = agregar(programa.vertexShader, {
      project_vertex: `gl_Position.z = (gl_Position.z + gl_Position.w) * ${AL_FRENTE} - gl_Position.w;`,
    });
  };
  const [fija, direccion] = [new Mesh(undefined, material), new Mesh(undefined, material)];
  const grupo = new Group();
  for (const malla of [fija, direccion]) {
    malla.receiveShadow = true;
    grupo.add(malla);
  }
  const cambiar = (malla: Mesh, piezas: readonly Pieza[]) => {
    malla.geometry.dispose();
    malla.geometry = aGeometria(armar(piezas));
  };
  let puesta = '';
  let tintes = DE_ENTRADA;
  let suyas = MONOPATIN;
  let baja = 0;
  const manubrio = new Box3();
  /** Se arma al subirse a otra: a pie no ocupa nada. */
  const armarla = (clase: Montura['clase'], pintura: number) => {
    suyas = PIEZAS[clase];
    const { alTubo, puno, manubrio: donde } = suyas;
    const manos = [-puno, puno].flatMap((x) => manoDe([x, donde.y, donde.z + alTubo], tintes));
    cambiar(fija, suyas.fijas(pintura));
    cambiar(direccion, [...suyas.doblan(pintura), ...manos]);
    direccion.position.z = -alTubo;
    manubrio.setFromCenterAndSize(
      new Vector3(0, donde.y, donde.z + alTubo),
      new Vector3(puno * ENTRE_LAS_MANOS, AL_TOCAR, AL_TOCAR).multiplyScalar(2),
    );
  };
  armarla('monopatin', NEGRO);
  const alReves = new Matrix4();
  const toca = new Vector3();
  return {
    grupo,
    poner({ x, z }, { clase, vehiculo, tono, ojos, rumbo, dobla }) {
      const cual = `${vehiculo} ${tono}`;
      if (puesta !== cual) {
        puesta = cual;
        const { pinturas = [] } = vehiculos[vehiculo]?.modelo ?? {};
        armarla(clase, pinturas[Math.floor(tono * pinturas.length)] ?? NEGRO);
      }
      const { y, z: alFrente } = suyas.manubrio;
      grupo.position.set(x, ojos - y + alFrente * baja, z);
      grupo.rotation.y = -rumbo;
      direccion.rotation.y = -dobla;
    },
    vestir({ mangas, piel }) {
      tintes = { mangas, piel };
      // Se vuelve a armar la próxima vez que se ponga.
      puesta = '';
    },
    ajustar(aspecto) {
      // Una pantalla ancha abarca menos hacia abajo: en el mismo sitio quedaría contra el borde.
      baja = bajadaAPie(aspecto, EN_LA_PANTALLA);
    },
    tocan(rayo) {
      direccion.updateWorldMatrix(true, false);
      const suyo = rayo.clone().applyMatrix4(alReves.copy(direccion.matrixWorld).invert());
      return suyo.intersectBox(manubrio, toca) !== null;
    },
  };
}
