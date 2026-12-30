import { crearAzar } from '../azar/azar.ts';
import type { Ave, CruzaElCielo, Rango } from '../ciudad/contrato.ts';
import { suavizar } from '../gente/persona.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { aletear, COLA_QUIETA, type PosturaDeAve } from './ave.ts';

/** Metros en los que crece al llegar y se encoge al irse. */
const ASOMO = 45;
const TROZO = 0.05;
/** Gravedad, para saber cuánto se ladea al girar. */
const PESO = 9.8;
const LADEO_MAXIMO = 0.9;

/** Una bandada que cruza el cielo, con los sitios en metros. */
export interface Cruzan extends Omit<Ave, 'rutina'> {
  readonly rutina: Omit<CruzaElCielo, 'sitios'> & { readonly sitios: readonly Punto[] };
}

const entre = ([desde, hasta]: Rango, azar: number) => desde + (hasta - desde) * azar;
const entero = ([desde, hasta]: Rango, azar: number) =>
  Math.min(desde + Math.floor((hasta - desde + 1) * azar), hasta);

/** Todo lo que se decide de una pasada. Con el mismo número sale siempre la misma. */
function planear({ id, rutina }: Cruzan, numero: number) {
  const { cantidad, altura, rumbo, desvio, vueltas, radio, llegada } = rutina;
  const azar = crearAzar(numero, 'cruce', id);
  const cuantas = entero(cantidad, azar());
  const alto = entre(altura, azar());
  const mitad = azar() < 0.5 ? -1 : 1;
  const hacia = ((rumbo + (azar() * 2 - 1) * desvio) * Math.PI) / 180;
  const giros = entero(vueltas, azar());
  const vuelta = entre(radio, azar());
  return {
    cuantas,
    alto,
    lado: mitad,
    hacia,
    vuelta,
    curva: giros * vuelta * Math.PI * 2,
    largo: llegada * 2 + giros * vuelta * Math.PI * 2,
  };
}

/** Cómo va `i` en la bandada: metros que se atrasa, que se abre y que sube. */
function acomodar({ id, rutina }: Cruzan, numero: number, i: number) {
  const [largo, ancho, alto] = rutina.separacion;
  const azar = crearAzar(numero, `ave-${i}`, id);
  return {
    atras: azar() * largo,
    afuera: (azar() - 0.5) * ancho,
    sube: (azar() - 0.5) * alto,
    compas: azar(),
  };
}

/** Segundos que dura una pasada, desde que asoma la primera hasta que se pierde la última. */
export function duracionDelCruce(cruzan: Cruzan, numero: number): number {
  const { cuantas, largo } = planear(cruzan, numero);
  let atras = 0;
  for (let i = 0; i < cuantas; i++) atras = Math.max(atras, acomodar(cruzan, numero, i).atras);
  return (largo + atras) / cruzan.velocidad;
}

/** Dónde va cada ave de una pasada. No guarda nada. */
export function posarCruce(
  cruzan: Cruzan,
  { numero, reloj, sitio }: { numero: number; reloj: number; sitio: number },
): PosturaDeAve[] {
  const centro = cruzan.rutina.sitios[sitio] ?? cruzan.rutina.sitios[0];
  if (reloj < 0 || !centro) return [];
  const { velocidad, aleteo, aumento } = cruzan;
  const { llegada, quiebro } = cruzan.rutina;
  const { cuantas, alto, lado, hacia, vuelta, curva, largo } = planear(cruzan, numero);
  const [sen, cos] = [Math.sin(hacia), Math.cos(hacia)];

  return Array.from({ length: cuantas }, (_, i): PosturaDeAve => {
    const { atras, afuera, sube, compas } = acomodar(cruzan, numero, i);
    const fase = compas * 40;
    const en = (segundos: number) => {
      const va = segundos * velocidad - atras - llegada;
      const recto = va < 0 ? va : Math.max(va - curva, 0);
      const angulo = vuelta === 0 ? 0 : Math.min(Math.max(va, 0), curva) / vuelta;
      const radio =
        vuelta + afuera + quiebro * (Math.sin(segundos * 1.9 + fase) + Math.sin(segundos * 0.83));
      const adelante = recto + Math.sin(angulo) * radio;
      const alLado = -lado * Math.cos(angulo) * radio;
      return {
        x: centro.x + sen * adelante + cos * alLado,
        y: alto + sube + quiebro * 0.6 * Math.sin(segundos * 1.3 + fase * 2),
        z: centro.z - cos * adelante + sen * alLado,
      };
    };
    const [antes, ahora, despues] = [en(reloj - TROZO), en(reloj), en(reloj + TROZO)];
    const rumboDe = (a: typeof ahora, b: typeof ahora) => Math.atan2(b.x - a.x, a.z - b.z);
    const giro = rumboDe(ahora, despues) - rumboDe(antes, ahora);
    const porSegundo = Math.atan2(Math.sin(giro), Math.cos(giro)) / TROZO;
    const ladeo = Math.atan((porSegundo * velocidad) / PESO);
    const plano = Math.hypot(despues.x - antes.x, despues.z - antes.z);
    const andado = reloj * velocidad - atras;
    const asoma = Math.min(andado, largo - andado) / ASOMO;
    return {
      ...ahora,
      rumbo: rumboDe(antes, despues),
      cabeceo: -Math.atan2(despues.y - antes.y, plano),
      ladeo: Math.min(Math.max(ladeo, -LADEO_MAXIMO), LADEO_MAXIMO),
      alas: 1,
      golpe: aletear(aleteo, reloj, compas),
      cuello: 0,
      cola: COLA_QUIETA,
      tamano: aumento * suavizar(Math.min(Math.max(asoma, 0), 1)),
    };
  });
}
