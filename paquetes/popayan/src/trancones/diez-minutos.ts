import {
  avanzarTrafico,
  crearAzar,
  crearCalles,
  crearCirculacion,
  crearProyeccion,
  dondeEsta,
  dondeVa,
  type Pose,
  type Punto,
  sacarPeatones,
  segundosCaminando,
} from '@popatown/core';
import { popayan } from '../index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const peatones = sacarPeatones(popayan, proyeccion);
/** Metros a cada lado de quien va a pie. */
const MEDIO_CUERPO = 0.25;

/**
 * Una sola corrida engaña: correr un muro un milímetro mueve el eje de la calle y cambia todo lo que
 * sigue. Por eso cada sitio se simula con otras semillas y con las calles corridas, en milímetros.
 * Cada sitio va en su archivo de pruebas: cada archivo corre en su propio hilo, y estas son las más lentas.
 */
export const CORRIDAS = [
  { semilla: popayan.trafico?.semilla ?? 1, milimetros: 0 },
  { semilla: 4, milimetros: 1 },
  { semilla: 5, milimetros: 3 },
];

/** Corre cada esquina a un lado, igual en todas las vías que llegan a ella. */
function correrCalles(milimetros: number) {
  return popayan.vias.map((via) => ({
    ...via,
    trazado: via.trazado.map((punto) => {
      const { x, z } = proyeccion.aMetros(punto);
      const azar = crearAzar(milimetros, 'muros', `${Math.round(x)},${Math.round(z)}`);
      const lado = () => ((azar() * 2 - 1) * milimetros) / 1000;
      return proyeccion.aCoordenada({ x: x + lado(), z: z + lado() });
    }),
  }));
}

/** Qué ve quien se queda diez minutos en un sitio, en metros desde el parque. */
export function diezMinutosEn(
  { x, z }: Punto,
  { semilla, milimetros }: (typeof CORRIDAS)[number],
  /** Segundos quieto en que alguien ya está trancado. Donde hay semáforo se espera más. */
  trancado = 30,
): Resultado {
  const calles = crearCalles({ ...popayan, vias: correrCalles(milimetros) }, proyeccion);
  if (!calles || !popayan.trafico) throw new Error('Faltan las calles');
  const { red, vehiculos, tapa } = calles;
  const foco = { x, z };
  const problemas = new Set<string>();
  const cerca = new Set<string>();
  let [motos, todos] = [0, 0];
  let actual = crearCirculacion(calles, { ...popayan.trafico, semilla }, foco);
  const alEmpezar = actual.carros.filter(({ espera }) => espera <= 0).length;
  if (alEmpezar <= 60) problemas.add(`solo ${alEmpezar} al empezar`);
  for (let paso = 0; paso < 10 * 60 * 30; paso++) {
    actual = avanzarTrafico(actual, calles, { foco }, 1 / 30);
    for (const { id, quieto } of actual.carros)
      if (quieto > trancado) problemas.add(`${id}: trancado`);
    if (paso % 10 !== 0) continue;
    const enLaCalle = actual.carros
      .filter(({ espera }) => espera <= 0)
      .map(({ id, viaje, vehiculo, ruta, avance }) => {
        const { largo = 0, ancho = 0, adelanta } = vehiculos[vehiculo] ?? {};
        return {
          quien: `${id}-${viaje}`,
          largo,
          ancho,
          ...dondeVa(red, ruta, avance, adelanta),
        };
      });
    const seVe = enLaCalle.some(
      (uno) => Math.hypot(uno.x - x, uno.z - z) < 120 && !tapa?.(foco, uno),
    );
    if (!seVe) problemas.add('no se ve ninguno');
    for (const peaton of peatones) {
      const pie = dondeEsta(peaton, segundosCaminando(peaton, actual.reloj));
      const cuerpo = { ...pie, largo: MEDIO_CUERPO * 2, ancho: MEDIO_CUERPO * 2 };
      const carro = enLaCalle.find((uno) => seTocan(uno, cuerpo));
      if (carro) problemas.add(`${carro.quien}: encima de ${peaton.id}`);
    }
    todos += enLaCalle.length;
    motos += enLaCalle.filter(({ ancho }) => ancho < 1).length;
    for (const [i, uno] of enLaCalle.entries()) {
      if (Math.hypot(uno.x - x, uno.z - z) < 12) cerca.add(uno.quien);
      for (const otro of enLaCalle.slice(i + 1)) {
        if (seTocan(uno, otro)) problemas.add(`${uno.quien} y ${otro.quien}: encimados`);
      }
    }
  }
  return { problemas: [...problemas], pasan: cerca.size, motos: motos / todos };
}

interface Resultado {
  /** Trancados, encimados y ratos sin ver a nadie. */
  readonly problemas: readonly string[];
  /** Cuántos vehículos le pasaron a menos de 12 m. */
  readonly pasan: number;
  /** Qué parte de los vehículos son motos, de 0 a 1. */
  readonly motos: number;
}

interface Caja extends Pose {
  readonly largo: number;
  readonly ancho: number;
}

/** Si dos rectángulos girados se montan: no hay ningún eje que los separe. */
function seTocan(a: Caja, b: Caja): boolean {
  const [dx, dz] = [a.x - b.x, a.z - b.z];
  // Al cuadrado: se pregunta por millones de parejas, y casi ninguna está cerca.
  if (dx * dx + dz * dz > ((a.largo + b.largo) / 2 + 1) ** 2) return false;
  return [a.rumbo, a.rumbo + Math.PI / 2, b.rumbo, b.rumbo + Math.PI / 2].every((rumbo) => {
    const alcance = (caja: Caja) =>
      (caja.largo * Math.abs(Math.cos(caja.rumbo - rumbo)) +
        caja.ancho * Math.abs(Math.sin(caja.rumbo - rumbo))) /
      2;
    const distancia = dx * Math.sin(rumbo) - dz * Math.cos(rumbo);
    return Math.abs(distancia) <= alcance(a) + alcance(b);
  });
}
