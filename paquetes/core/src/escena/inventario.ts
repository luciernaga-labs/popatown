import { BatchedMesh, Group, Mesh, type Object3D } from 'three';
import { reunirAves } from '../animales/aves.ts';
import { reunirAnimales } from '../animales/manada.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import { apoyarCasas } from '../edificio/apoyo.ts';
import { reunirManecillas } from '../edificio/manecillas.ts';
import { crearEstimador } from '../estimadas/estimar.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearCalles } from '../transito/calles.ts';
import { crearAnimales } from './animales.ts';
import { crearArboles } from './arboles.ts';
import { crearEdificios } from './edificios.ts';
import { crearGente } from './gente.ts';
import { crearObjetos } from './objetos.ts';
import { pesarMallas } from './peso.ts';
import { crearSuelo } from './suelo.ts';
import { crearTelas } from './telas.ts';
import { crearTransito } from './transito.ts';
import { crearBrisa } from './viento.ts';

export interface Peso {
  /** Los de la ciudad quieta, toda de cerca: cada copia de un objeto cuenta. */
  readonly triangulos: number;
  /** Megas de las mallas. Las copias de un objeto comparten la suya. */
  readonly megas: number;
}

export interface Inventario extends Peso {
  readonly partes: Readonly<Record<string, Peso>>;
  /** Cada edificio, modelo y especie por aparte. Es lento: solo se pide si hay que explicar. */
  detallar(): Promise<readonly (Peso & { readonly nombre: string })[]>;
}

const sinPausas = async () => {};

/**
 * Cuánto pesa la ciudad, sin tarjeta gráfica ni página: arma las mismas mallas que `crearEscena`. Faltan los
 * letreros, que piden un lienzo, y lo que casi no pesa, como la lluvia, el humo y las hojas del piso.
 */
export async function inventariar(ciudad: Ciudad): Promise<Inventario> {
  const proyeccion = crearProyeccion(ciudad.origen);
  const relieve = crearRelieve(ciudad, proyeccion);
  const estimar = crearEstimador(ciudad, proyeccion, relieve.terrenoEn);
  const apoyos = apoyarCasas(ciudad, proyeccion, relieve.terrenoEn, estimar);
  const brisa = crearBrisa(ciudad.viento);

  const { edificios, objetos = [], modelos = {}, arboles = [], especies = {} } = ciudad;
  const levantar = async (edificios: Ciudad['edificios']) => {
    const casas = crearEdificios({ ...ciudad, edificios }, proyeccion, relieve, apoyos, estimar);
    await casas.levantar(sinPausas);
    return pesar(casas.grupo);
  };
  const poner = (
    objetos: NonNullable<Ciudad['objetos']>,
    agujas?: ReturnType<typeof reunirManecillas>,
  ) => {
    const suyos = crearObjetos({ ...ciudad, objetos }, relieve, proyeccion, true, agujas);
    return pesar(new Group().add(...(suyos?.mallas ?? [])));
  };
  const sembrar = async (arboles: NonNullable<Ciudad['arboles']>) => {
    const suyos = crearArboles({ ...ciudad, arboles }, relieve, proyeccion, true, brisa);
    await suyos.levantar(sinPausas);
    return pesar(suyos.grupo);
  };

  const suelo = crearSuelo(relieve, ciudad, proyeccion);
  const completarSuelo = await suelo.levantar(sinPausas, () => true);
  await completarSuelo(sinPausas);
  const calles = crearCalles(ciudad, proyeccion);
  const animales = {
    ...reunirAnimales(ciudad, relieve.partes, proyeccion, true),
    aves: reunirAves(ciudad, proyeccion, relieve),
    companero: ciudad.companero,
    vehiculos: ciudad.vehiculos,
  };
  /** De lo que se mueve solo cuentan las megas: cuántos se pintan lo decide la escena en cada cuadro. */
  const sinTriangulos = (cosa: Object3D | undefined): Peso => ({ ...pesar(cosa), triangulos: 0 });
  const partes = {
    edificios: await levantar(edificios),
    árboles: await sembrar(arboles),
    suelo: pesar(new Group().add(suelo.grupo, suelo.calzada)),
    objetos: poner(objetos, reunirManecillas(ciudad, proyeccion, apoyos)),
    telas: pesar(crearTelas(ciudad, proyeccion, brisa, apoyos)?.malla),
    tránsito: sinTriangulos(calles && crearTransito(ciudad, calles, relieve).grupo),
    gente: sinTriangulos(crearGente(ciudad, relieve, proyeccion, true, undefined, true).grupo),
    animales: sinTriangulos(crearAnimales(animales, relieve).grupo),
  };
  const sumar = (cual: keyof Peso) =>
    Object.values(partes).reduce((suma, parte) => suma + parte[cual], 0);

  return {
    triangulos: sumar('triangulos'),
    megas: sumar('megas'),
    partes,
    async detallar() {
      const cosas = [];
      for (const edificio of edificios) {
        const { id, nombre } = edificio;
        cosas.push({ nombre: nombre ? `${id}, ${nombre}` : id, ...(await levantar([edificio])) });
      }
      for (const clave of Object.keys(modelos)) {
        const copias = objetos.filter(({ modelo }) => modelo === clave);
        cosas.push({ nombre: `${clave} (${copias.length} copias)`, ...poner(copias) });
      }
      for (const clave of Object.keys(especies)) {
        const suyos = arboles.filter(({ especie }) => especie === clave);
        cosas.push({ nombre: `${clave} (${suyos.length} árboles)`, ...(await sembrar(suyos)) });
      }
      return cosas;
    },
  };
}

function pesar(raiz: Object3D | undefined): Peso {
  let triangulos = 0;
  raiz?.traverse((cosa) => {
    if (!(cosa instanceof Mesh)) return;
    if (!(cosa instanceof BatchedMesh)) {
      const { index, attributes } = cosa.geometry;
      triangulos += (index?.count ?? attributes['position']?.count ?? 0) / 3;
      return;
    }
    for (let i = 0; i < cosa.instanceCount; i++) {
      triangulos += (cosa.getGeometryRangeAt(cosa.getGeometryIdAt(i))?.count ?? 0) / 3;
    }
  });
  return { triangulos, megas: raiz ? pesarMallas(raiz) : 0 };
}
