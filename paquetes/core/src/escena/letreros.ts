import {
  CanvasTexture,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  RGFormat,
} from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import {
  acomodar,
  armarLetreros,
  largoDe,
  letrerosDe,
  MAYUSCULA,
  RENGLON,
} from '../edificio/letreros.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { aGeometria } from './geometria.ts';

/** Una letra corriente, para no imitar la de ninguna marca. */
const LETRA = 'Arial, Helvetica, sans-serif';
/** Alto de una mayúscula de esa letra, en partes de su tamaño. */
const PROPORCION = 0.716;

/** Todos los letreros en una sola llamada: una imagen con los textos y un rectángulo por letrero. */
export function crearLetreros(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  apoyos: Apoyos,
): Mesh | undefined {
  const letreros = edificios.flatMap((edificio) =>
    letrerosDe(edificio, estilo, proyeccion).map((letrero) => ({
      ...letrero,
      base: letrero.base + apoyos(edificio.id).base,
    })),
  );
  const lienzo = document.createElement('canvas');
  const pincel = lienzo.getContext('2d');
  if (letreros.length === 0 || !pincel) return undefined;

  const { largo: ancho, renglones, escritos } = acomodar(letreros);
  const alto = Math.ceil(RENGLON * MAYUSCULA);
  lienzo.width = Math.ceil(ancho * MAYUSCULA);
  lienzo.height = alto * renglones;
  pincel.fillRect(0, 0, lienzo.width, lienzo.height);
  pincel.fillStyle = 'white';
  pincel.textAlign = 'center';
  for (const { letrero, renglon, inicio } of escritos) {
    const largo = largoDe(letrero) * MAYUSCULA;
    const escribir = (tamano: number) => {
      pincel.font = `bold ${tamano}px ${LETRA}`;
      return pincel.measureText(letrero.texto).width;
    };
    const tamano = MAYUSCULA / PROPORCION;
    const ocupa = escribir(tamano);
    // Si no cabe se achica entero: la letra de cada equipo tiene un ancho un poco distinto.
    if (ocupa > largo) escribir((tamano * largo) / ocupa);
    pincel.fillText(
      letrero.texto,
      inicio * MAYUSCULA + largo / 2,
      renglon * alto + ((RENGLON + 1) / 2) * MAYUSCULA,
    );
  }

  const { malla, uv } = armarLetreros(letreros);
  const geometria = aGeometria(malla);
  geometria.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const textos = new CanvasTexture(lienzo);
  // Three.js lee la transparencia en el verde: con dos canales basta, y pesa la mitad.
  textos.format = RGFormat;
  // Las versiones pequeñas evitan que titilen de lejos; lo demás, que se borren al mirarlos de lado.
  textos.minFilter = LinearMipmapLinearFilter;
  textos.anisotropy = 8;
  const dibujo = new Mesh(
    geometria,
    new MeshLambertMaterial({
      vertexColors: true,
      alphaMap: textos,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  dibujo.receiveShadow = true;
  return dibujo;
}
