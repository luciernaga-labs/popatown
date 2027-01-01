import type { MeshLambertMaterial } from 'three';
import { POR_GASTO, POR_SEMILLA } from '../suelo/pavimento.ts';
import { agregar } from './programa.ts';
import { pedirManchas, promediar } from './ruido.ts';

// Todo lo de aquí es estimado, comparando con fotos de calles de verdad.

const FUNCIONES = `
  attribute vec4 via;
  varying highp vec4 vVia;
  varying highp vec2 vCalzada;`;

const CUENTAS = `
  varying highp vec4 vVia;
  varying highp vec2 vCalzada;
  uniform sampler2D ruido;
  uniform float medioRuido;

  // Con números pequeños: en un celular, el seno de uno grande pierde los decimales y el azar se vuelve rayas.
  highp float azarDe(highp vec3 celda) {
    highp vec3 p = fract(celda * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  // Cuánto tapa una línea de ese grueso. Si es más fina que un píxel, se aclara en vez de titilar.
  float trazo(float lejos, float grueso, float pixel) {
    float visto = max(grueso, pixel);
    return clamp((visto * 0.5 - lejos) / pixel + 0.5, 0.0, 1.0) * min(grueso / pixel, 1.0);
  }
  // Cuánto se ve algo de ese tamaño: nada cuando un píxel ya tapa la mitad.
  float alcanza(float tamano, float pixel) { return clamp(2.0 - pixel * 4.0 / tamano, 0.0, 1.0); }`;

/** Suma el desgaste de la calzada al color que ya trae: el asfalto y el concreto. La pintura va encima. */
const DESGASTE = `
  {
    highp float u = vVia.x;
    highp float v = vVia.y;
    highp float faltan = vVia.w;
    highp float seccion = abs(vVia.z);
    highp float gasto = floor(seccion / ${POR_GASTO.toFixed(1)});
    seccion -= gasto * ${POR_GASTO.toFixed(1)};
    highp float semilla = floor(seccion / ${POR_SEMILLA.toFixed(1)});
    float media = seccion - semilla * ${POR_SEMILLA.toFixed(1)};
    vec2 pixel = max(fwidth(vVia.xy), vec2(0.0005));
    float pixelMayor = max(pixel.x, pixel.y);
    float grande = texture2D(ruido, mat2(0.8, 0.6, -0.6, 0.8) * vCalzada / 37.0).r - medioRuido;
    float grano = texture2D(ruido, mat2(0.6, -0.8, 0.8, 0.6) * vCalzada / 0.8).r - medioRuido;
    // La piedra del asfalto se ve solo de muy cerca: más lejos sería pura arena que titila.
    highp vec2 pisado = fwidth(vCalzada);
    float cercania = max(pisado.x, pisado.y);
    float piedra = 0.0;
    if (cercania < 0.028) {
      highp vec2 fina = mod(floor(vCalzada / 0.014), 512.0);
      highp vec2 gruesa = mod(floor(vCalzada / 0.037 + grano * 1.5), 512.0);
      piedra = (azarDe(vec3(fina, 5.0)) - 0.5) * alcanza(0.028, cercania)
        + (azarDe(vec3(gruesa, 6.0)) - 0.5) * 0.5 * alcanza(0.056, cercania);
    }
    // En el cruce las calles cambian de rumbo: lo que sigue a la calle se borra antes de llegar.
    float enLaCuadra = smoothstep(5.0, 10.0, min(u, faltan));
    float alBordillo = media - abs(v);
    float tono;

    if (vVia.z > 0.0) {
      tono = 1.0 + grande * 0.13 + grano * 0.07 + piedra * 0.11;
      float carril = media > 3.0 ? abs(abs(v) - media * 0.42) : abs(v);
      float llanta = (carril - 0.75) / 0.3;
      tono += enLaCuadra * (0.04 * exp(-llanta * llanta) - 0.04 * exp(-carril * carril * 9.0));

      // Un sorteo por cada nueve metros: qué parche, grieta o tapa le tocó.
      highp float celda = floor(u / 9.0);
      highp float centro = (celda + 0.5) * 9.0;
      float cabe = step(13.0, min(centro, u + faltan - centro));
      vec4 suerte = vec4(
        azarDe(vec3(celda, semilla, 1.0)), azarDe(vec3(celda, semilla, 2.0)),
        azarDe(vec3(celda, semilla, 3.0)), azarDe(vec3(celda, semilla, 4.0)));
      float enCelda = u - centro;

      vec2 parche = vec2(0.5 + 1.6 * suerte.y, 0.35 + 0.75 * suerte.z);
      vec2 alParche = abs(vec2(enCelda - (suerte.w - 0.5) * 4.0, v - (suerte.z - 0.5) * media)) - parche;
      vec2 enParche = clamp(0.5 - (alParche + grande * 0.12) / pixel, 0.0, 1.0);
      float hayParche = cabe * step(suerte.x, 0.34 + 0.13 * gasto) * enParche.x * enParche.y;
      tono += hayParche * (suerte.y < 0.7 ? -0.1 : 0.06) - hayParche * grano * 0.12;

      highp float vaiven = grande * 1.3 + grano * 0.12 + (suerte.y - 0.5) * 0.35 * enCelda;
      float grieta = trazo(abs(v - (suerte.w - 0.5) * media * 1.2 - vaiven), 0.03 + 0.012 * gasto, pixel.y);
      grieta *= smoothstep(4.3, 3.2, abs(enCelda)) * step(0.62 - 0.28 * gasto, suerte.x) * cabe;
      tono -= grieta * 0.17;

      // La piel de cocodrilo: el borde de las manchas del ruido ya leído, donde la mancha grande dice.
      if (gasto > 0.5) {
        float cansado = smoothstep(0.0, 0.1, grande + 0.07 * gasto - 0.1) * enLaCuadra;
        float red = 1.0 - smoothstep(0.012, 0.045, abs(grano));
        tono -= cansado * (0.05 + red * 0.2 * alcanza(0.1, pixelMayor)) + enLaCuadra * 0.03;
      }

      // Los carros parquean junto al bordillo y gotean casi siempre en el mismo sitio.
      highp float puesto = floor(u / 5.5);
      float gotea = azarDe(vec3(puesto, semilla, 5.0));
      float lado = fract(gotea * 7.0) > 0.5 ? 1.0 : -1.0;
      vec2 alAceite = vec2(u - (puesto + 0.35 + 0.3 * gotea) * 5.5, v * lado - media + 1.2 + 0.5 * fract(gotea * 3.0));
      float lejosDelAceite = length(alAceite * vec2(0.6 + gotea * 0.6, 1.2)) - grande * 0.5 - grano * 0.12;
      tono -= enLaCuadra * step(0.45, gotea) * 0.12 * smoothstep(0.42, 0.05, lejosDelAceite);

      float deTapa = length(vec2(enCelda - (suerte.z - 0.5) * 5.0, v - (suerte.y - 0.5) * media * 0.8));
      float hayTapa = cabe * step(0.44, suerte.x) * step(suerte.x, 0.56);
      tono += hayTapa * (0.05 * clamp((0.48 - deTapa) / pixelMayor + 0.5, 0.0, 1.0)
        - 0.2 * clamp((0.31 - deTapa) / pixelMayor + 0.5, 0.0, 1.0)
        - 0.2 * trazo(abs(deTapa - 0.32), 0.025, pixelMayor));
    } else {
      tono = 1.0 + grande * 0.16 + grano * 0.08 + piedra * 0.04;
      highp float losa = floor(u / 4.0);
      float deLosa = azarDe(vec3(losa, semilla, v > 0.0 ? 7.0 : 8.0));
      tono += enLaCuadra * (deLosa - 0.5) * 0.11;
      float aLoAncho = abs(u - floor(u / 4.0 + 0.5) * 4.0);
      float junta = max(trazo(aLoAncho, 0.02, pixel.x), trazo(abs(v), 0.02, pixel.y));
      tono -= enLaCuadra * junta * 0.3;
      float rota = trazo(abs(aLoAncho - 1.1 - 0.25 * sin(v * 1.7 + deLosa * 9.0) - 0.05 * sin(v * 7.0)), 0.014, pixel.x);
      tono -= enLaCuadra * rota * step(0.82, deLosa) * 0.2;
    }

    // Contra el bordillo se junta el polvo que arrastra el agua.
    float cuneta = smoothstep(0.6, 0.08, alBordillo + grande * 0.7);
    tono -= enLaCuadra * cuneta * 0.16;

    // Un sumidero antes de cada esquina, del lado que toque.
    float lado = azarDe(vec3(semilla, 3.0, 9.0)) > 0.5 ? 1.0 : -1.0;
    vec2 enRejilla = vec2(faltan - 8.0, media - v * lado - 0.27);
    vec2 dentro = clamp((vec2(0.42, 0.2) - abs(enRejilla)) / pixel + 0.5, 0.0, 1.0);
    float barra = smoothstep(0.25, 0.75, abs(fract(enRejilla.x / 0.07) - 0.5) * 2.0);
    float rejilla = mix(0.5, barra, alcanza(0.07, pixel.x));
    tono -= dentro.x * dentro.y * step(20.0, u) * (0.2 + 0.4 * rejilla);

    diffuseColor.rgb *= tono * tono;
  }`;

/**
 * Le da a la calzada su grano, sus huellas, parches y juntas, sin texturas nuevas: dos lecturas del ruido que ya
 * usan los muros y lo demás son cuentas. La geometría debe traer en `via` los números de `EnLaVia`. Va después de
 * `PisosPintados.vestir`, y así la pintura queda encima.
 */
export function gastarPavimento(material: MeshLambertMaterial): void {
  const ruido = pedirManchas();
  const uniformes = { ruido: { value: ruido }, medioRuido: { value: promediar(ruido) } };
  const [antes, clave] = [material.onBeforeCompile, material.customProgramCacheKey()];
  material.onBeforeCompile = (programa, pintor) => {
    antes.call(material, programa, pintor);
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader = agregar(programa.vertexShader, {
      common: FUNCIONES,
      begin_vertex: `
        vVia = via;
        vCalzada = position.xz;`,
    });
    programa.fragmentShader = agregar(programa.fragmentShader, {
      common: CUENTAS,
      color_fragment: DESGASTE,
    });
  };
  material.customProgramCacheKey = () => `${clave}|pavimento`;
}
