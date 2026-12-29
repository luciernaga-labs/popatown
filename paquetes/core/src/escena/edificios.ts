import {
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Shape,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { alturaDe } from '../ciudad/altura.ts';
import type { Ciudad, Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

/** Une todos los edificios en una malla: el color va en los vértices y se dibuja de una sola vez. */
export function crearEdificios({ edificios, estilo }: Ciudad, proyeccion: Proyeccion): Mesh {
  const volumenes = edificios.map((edificio) => crearVolumen(edificio, estilo, proyeccion));
  const malla = new Mesh(
    mergeGeometries(volumenes),
    new MeshLambertMaterial({ vertexColors: true }),
  );
  for (const volumen of volumenes) volumen.dispose();
  return malla;
}

function crearVolumen(edificio: Edificio, estilo: Estilo, proyeccion: Proyeccion) {
  const contorno = edificio.contorno.map((coordenada) => {
    const { x, z } = proyeccion.aMetros(coordenada);
    return new Vector2(x, -z);
  });
  const volumen = new ExtrudeGeometry(new Shape(contorno), {
    depth: alturaDe(edificio, estilo),
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);

  const techo = new Color(estilo.colores.techo);
  const muro = new Color(estilo.colores.muro);
  const normales = volumen.getAttribute('normal');
  const colores: number[] = [];
  for (let i = 0; i < normales.count; i++) {
    colores.push(...(normales.getY(i) > 0.5 ? techo : muro).toArray());
  }
  volumen.setAttribute('color', new Float32BufferAttribute(colores, 3));
  return volumen;
}
