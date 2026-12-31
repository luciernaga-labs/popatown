import type { Color, MeshLambertMaterial } from 'three';
import { METROS } from '../alumbrado/mapa.ts';
import { agregar } from './programa.ts';
import { pedirManchas } from './ruido.ts';
import { LEER_CUBIERTO, type Techos } from './techos.ts';

/** Lo que cambia con el tiempo. Lo comparten todos los pisos. */
export interface DatosDelAgua {
  /** De 0 a 1. */
  readonly mojado: { value: number };
  readonly lluvia: { value: number };
  /** El de las gotas, de 0 a 1. */
  readonly reloj: { readonly value: number };
  /** Lo que se refleja, como sale antes de la exposición. */
  readonly reflejado: { readonly value: Color };
}

/** Metros hasta donde se mira si hay techo, y desde donde se deja de mirar poco a poco. */
const MIRA_TECHOS = { hasta: 25, desde: 20 };
/** Metros entre una mancha de charcos y otra. */
const CHARCOS = 11;
/** Lo mismo para las manchas que tuercen la orilla de lo seco. */
const ORILLA = 4;
/** Salpicaduras que caen en un sitio en una vuelta del reloj. Entero, para que no salten. */
const SALPICA = 60;

/**
 * Hace que un piso se vea mojado: más oscuro, con charcos y con el cielo y los faroles reflejados. Va después de
 * cualquier otro cambio a su color y antes de `LucesDeNoche.alumbrar`. En seco solo cuesta una pregunta.
 */
export function mojarPiso(
  material: MeshLambertMaterial,
  techos: Techos,
  datos: DatosDelAgua,
): void {
  const uniformes = { ...techos.uniformes, ...datos, charcos: { value: pedirManchas() } };
  const [antes, clave] = [material.onBeforeCompile, material.customProgramCacheKey()];
  material.onBeforeCompile = (programa, pintor) => {
    antes.call(material, programa, pintor);
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: 'varying highp vec3 vDonde;',
      begin_vertex: 'vDonde = position;',
    });
    programa.fragmentShader = agregar(programa.fragmentShader, PIXELES);
  };
  material.customProgramCacheKey = () => `${clave}|mojado`;
}

const PIXELES = {
  common: `
    varying highp vec3 vDonde;
    uniform float mojado, lluvia, reloj;
    uniform vec3 reflejado;
    uniform sampler2D charcos;
    ${LEER_CUBIERTO}
    // Anillos que se abren donde cae una gota, uno por celda. Dice cuánto tuerce el reflejo.
    float salpicar(highp vec2 lugar) {
      highp vec2 celda = mod(floor(lugar), 256.0);
      float suerte = fract(sin(dot(celda, vec2(12.9898, 78.233))) * 4375.85);
      float edad = fract(reloj * ${SALPICA.toFixed(1)} + suerte);
      vec2 centro = 0.35 + 0.3 * vec2(suerte, fract(suerte * 17.0));
      float anillo = (length(fract(lugar) - centro) - edad * 0.32) / 0.05;
      return exp(-anillo * anillo) * (1.0 - edad);
    }`,
  // Aquí ya están el color con sus dibujos y hacia dónde mira la cara, y todavía no se ha sumado la luz.
  normal_fragment_maps: `
    if (mojado > 0.0) {
      vec3 haciaArriba = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 alOjo = normalize(vViewPosition);
      highp vec3 deAqui = vDonde - cameraPosition;
      float lejos = length(deAqui);
      float plano = smoothstep(0.75, 0.97, dot(normal, haciaArriba));
      float agua = mojado * plano;
      if (lejos < ${MIRA_TECHOS.hasta.toFixed(1)}) {
        // El agua no llega pareja hasta el alero: las mismas manchas de los charcos, más pequeñas, tuercen el borde.
        float cubre = cubiertoEn(vDonde.xz);
        float tuerce = texture2D(charcos, vDonde.xz / ${ORILLA.toFixed(1)}).r - 0.5;
        float bajoTecho = smoothstep(0.3, 0.7, cubre + tuerce * 6.0 * cubre * (1.0 - cubre));
        agua *= 1.0 - bajoTecho * (1.0 - smoothstep(${MIRA_TECHOS.desde.toFixed(1)}, ${MIRA_TECHOS.hasta.toFixed(1)}, lejos));
      }
      // El pasto se moja y no brilla. Se reconoce por el color: el dibujo no dice qué superficie es.
      float verde = (diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) / max(diffuseColor.g, 0.001);
      float brilla = agua * (1.0 - smoothstep(0.02, 0.12, verde));
      float hoyo = texture2D(charcos, vDonde.xz / ${CHARCOS.toFixed(1)}).r;
      float charco = brilla * smoothstep(0.0, 0.12, hoyo - 0.8 + 0.2 * mojado);
      float torcido = 0.0;
      if (lluvia > 0.0 && lejos < 12.0) {
        torcido = salpicar(vDonde.xz * 5.0) * lluvia * (1.0 - smoothstep(7.0, 12.0, lejos));
      }
      diffuseColor.rgb *= mix(1.0, 0.62, agua) * mix(1.0, 0.7, charco);
      // De frente el agua se ve transparente, y de lado, como un espejo.
      float deLado = 1.0 - max(dot(normal, alOjo), 0.0);
      float espejo = 0.03 + 0.97 * pow(deLado, 3.5);
      float refleja = brilla * mix(0.5, 0.72, charco) * espejo + charco * 0.05 + brilla * torcido * 0.12;
      totalEmissiveRadiance += reflejado * refleja;
      #ifdef CON_ALUMBRADO
        if (nivelDeLuz > 0.0) {
          // El mapa guarda la luz del piso y no el farol: se lee más allá, hacia donde va el reflejo.
          vec2 sigue = normalize(deAqui.xz) * (1.5 + 2.5 * deLado);
          vec4 farol = texture2D(mapaDeLuz, (vDonde.xz + sigue) / ${METROS.toFixed(1)} + 0.5);
          farol *= farol * farol;
          totalEmissiveRadiance += (coloresDeLuz[0] * farol.r + coloresDeLuz[1] * farol.g
            + coloresDeLuz[2] * farol.b + coloresDeLuz[3] * farol.a)
            * brilla * mix(0.1, 0.32, charco) * (0.35 + deLado * deLado) * (1.0 + 2.0 * torcido);
        }
      #endif
    }`,
};
