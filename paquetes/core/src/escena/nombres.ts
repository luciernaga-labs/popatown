import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  type PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  type Vector3Like,
} from 'three';

/** Metros. Más lejos no se lee, y de ahí en adelante se encoge hasta nada. */
const SE_LEE = 11;
const SE_VA = 12;
/** Alto del nombre por cada metro que lo separa de los ojos: en pantalla mide siempre lo mismo. */
const ALTO_POR_METRO = 0.038;
/** Metros. Muy cerca deja de encogerse. */
const ALTO_MINIMO = 0.07;
/** Metros de la coronilla al nombre. */
const SOBRE_LA_CABEZA = 0.1;

/** Puntos de la imagen donde se escriben todos, en dos columnas. */
const RENGLON = { ancho: 512, alto: 64 };
const COLUMNAS = 2;
const LETRA = 36;
const ORILLA = 20;

export interface Nombres {
  readonly malla: Mesh;
  /** Escribe el nombre en ese puesto. */
  escribir(puesto: number, nombre: string): void;
  /** Hay que llamarla en cada cuadro, antes de ponerlos. */
  empezar(camara: PerspectiveCamera): void;
  /** Lo deja sobre una cabeza que llega hasta ese punto. */
  poner(puesto: number, coronilla: Vector3Like): void;
  terminar(): void;
}

/** Los nombres de todos en una sola llamada, siempre de frente. Un muro los tapa como a cualquier otra cosa. */
export function crearNombres(cupo: number): Nombres {
  const filas = Math.ceil(cupo / COLUMNAS);
  const lienzo = document.createElement('canvas');
  lienzo.width = RENGLON.ancho * COLUMNAS;
  lienzo.height = RENGLON.alto * filas;
  const pincel = lienzo.getContext('2d');
  const imagen = new CanvasTexture(lienzo);
  imagen.colorSpace = SRGBColorSpace;

  const esquinas = new BufferAttribute(new Float32Array(cupo * 4 * 3), 3);
  const puestos = Array.from({ length: cupo }, (_, i) => i);
  const uv = puestos.flatMap((i) => {
    const [x, y] = [i % COLUMNAS, Math.floor(i / COLUMNAS)];
    const [izquierda, derecha] = [x / COLUMNAS, (x + 1) / COLUMNAS];
    const [arriba, abajo] = [1 - y / filas, 1 - (y + 1) / filas];
    return [izquierda, abajo, derecha, abajo, derecha, arriba, izquierda, arriba];
  });
  const forma = new BufferGeometry()
    .setAttribute('position', esquinas)
    .setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    .setIndex(puestos.flatMap((i) => [0, 1, 2, 0, 2, 3].map((punta) => i * 4 + punta)));
  const malla = new Mesh(
    forma,
    // Deja su profundidad: si dos nombres se cruzan, queda encima el más cercano.
    new MeshBasicMaterial({ map: imagen, transparent: true, alphaTest: 0.3, toneMapped: false }),
  );
  malla.frustumCulled = false;

  const [derecha, arriba, ojos] = [new Vector3(), new Vector3(), new Vector3()];
  let alguno = false;
  return {
    malla,
    escribir(puesto, nombre) {
      if (!pincel) return;
      const { ancho, alto } = RENGLON;
      const x = (puesto % COLUMNAS) * ancho;
      const y = Math.floor(puesto / COLUMNAS) * alto;
      pincel.clearRect(x, y, ancho, alto);
      pincel.font = `600 ${LETRA}px system-ui, sans-serif`;
      pincel.textAlign = 'center';
      pincel.textBaseline = 'middle';
      const cabe = ancho - ORILLA * 2;
      const largo = Math.min(pincel.measureText(nombre).width, cabe) + ORILLA * 2;
      pincel.fillStyle = 'rgb(0 0 0 / 62%)';
      pincel.beginPath();
      pincel.roundRect(x + (ancho - largo) / 2, y + 4, largo, alto - 8, (alto - 8) / 2);
      pincel.fill();
      pincel.fillStyle = 'white';
      pincel.fillText(nombre, x + ancho / 2, y + alto / 2 + 1, cabe);
      imagen.needsUpdate = true;
    },
    empezar(camara) {
      derecha.setFromMatrixColumn(camara.matrixWorld, 0);
      arriba.setFromMatrixColumn(camara.matrixWorld, 1);
      ojos.copy(camara.position);
      esquinas.array.fill(0);
      alguno = false;
    },
    poner(puesto, { x, y, z }) {
      const lejos = ojos.distanceTo({ x, y, z });
      const queda = Math.min((SE_VA - lejos) / (SE_VA - SE_LEE), 1);
      if (queda <= 0) return;
      const alto = Math.max(lejos * ALTO_POR_METRO, ALTO_MINIMO) * queda;
      const medio = (alto * RENGLON.ancho) / RENGLON.alto / 2;
      for (const [i, [lado, sube]] of ESQUINAS.entries()) {
        const [a, b] = [lado * medio, sube * alto];
        esquinas.setXYZ(
          puesto * 4 + i,
          x + derecha.x * a + arriba.x * b,
          y + SOBRE_LA_CABEZA + derecha.y * a + arriba.y * b,
          z + derecha.z * a + arriba.z * b,
        );
      }
      alguno = true;
    },
    terminar() {
      malla.visible = alguno;
      esquinas.needsUpdate = alguno;
    },
  };
}

/** En el orden de la imagen: abajo a la izquierda, y de ahí al contrario del reloj. */
const ESQUINAS = [
  [-1, 0],
  [1, 0],
  [1, 1],
  [-1, 1],
] as const;
