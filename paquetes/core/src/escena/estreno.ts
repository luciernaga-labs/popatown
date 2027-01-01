import {
  type Camera,
  DoubleSide,
  Mesh,
  MeshDepthMaterial,
  type Object3D,
  type Scene,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

/** Igual al que Three.js usa por dentro para la sombra, que no se puede pedir por adelantado. */
const DE_SOMBRA = new MeshDepthMaterial({ side: DoubleSide });

/**
 * Le pide a la tarjeta los programas con que esas cosas dan sombra. `WebGLRenderer.compile` solo pide los de sus
 * materiales. En un mismo grupo, todo debe dar sombra o nada. Three.js reconoce que el suyo es el mismo; si algún día cambia, se arma al pintar, como sin esto.
 */
export function pedirSombra(
  pintor: WebGLRenderer,
  mundo: Scene,
  camara: Camera,
  cosas: Object3D,
): void {
  if (!pintor.shadowMap.enabled) return;
  const antes: (() => void)[] = [];
  cosas.traverse((cosa) => {
    if (!(cosa instanceof Mesh) || !cosa.castShadow) return;
    const { material } = cosa;
    antes.push(() => {
      cosa.material = material;
    });
    cosa.material = DE_SOMBRA;
  });
  if (antes.length === 0) return;
  // El programa depende de dónde se pinta y de si hay niebla: la sombra no va al lienzo ni la tiene.
  const destino = new WebGLRenderTarget(1, 1);
  const [suyo, { fog }] = [pintor.getRenderTarget(), mundo];
  pintor.setRenderTarget(destino);
  mundo.fog = null;
  pintor.compile(cosas, camara, mundo);
  mundo.fog = fog;
  pintor.setRenderTarget(suyo);
  destino.dispose();
  for (const devolver of antes) devolver();
}

/**
 * Dibuja unas cosas por primera vez sin que nadie las vea: en un solo punto del lienzo, que tapa el cuadro que
 * sigue. La tarjeta termina de armar un programa al usarlo, y así eso pasa al cargar y no a mitad del paseo.
 */
export function dibujarAEscondidas(
  pintor: WebGLRenderer,
  mundo: Scene,
  camara: Camera,
  cosas: Object3D,
): void {
  const antes: (() => void)[] = [];
  cosas.traverse((cosa) => {
    const { visible, frustumCulled } = cosa;
    antes.push(() => Object.assign(cosa, { visible, frustumCulled }));
    cosa.visible = true;
    if (cosa instanceof Mesh) cosa.frustumCulled = false;
  });
  pintor.setScissor(0, 0, 1, 1);
  pintor.setScissorTest(true);
  pintor.render(mundo, camara);
  pintor.setScissorTest(false);
  for (const devolver of antes) devolver();
}
