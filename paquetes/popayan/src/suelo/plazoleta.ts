import { crearProyeccion, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { cuadras } from './calles.ts';
import { desdeElMuro } from './sitio.ts';

// La plazoleta entre la biblioteca y el museo. En las fotos su losa clara va partida por franjas oscuras; la
// distancia entre ellas es estimada.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

const CADA = 5;
const ANCHO = 0.5;
const OSCURA = 0x67635d;

const { entreMuros = 0, trazado: [sur, norte] = [] } = cuadras['via-32405492-plazoleta'] ?? {};

function franjas(): readonly Suelo[] {
  if (!sur || !norte) return [];
  const [a, b] = [aMetros(sur), aMetros(norte)];
  const cuantas = Math.floor(Math.hypot(b.x - a.x, b.z - a.z) / CADA);
  const sitio = desdeElMuro(sur, norte, 1);
  const orilla = entreMuros / 2;
  return Array.from({ length: cuantas }, (_, i) => (i + 1) * CADA).map((desde, i) => ({
    id: `plazoleta-franja-${i + 1}`,
    superficie: 'anden',
    contorno: [
      sitio(-orilla, desde),
      sitio(orilla, desde),
      sitio(orilla, desde + ANCHO),
      sitio(-orilla, desde + ANCHO),
    ].map(aCoordenada),
    color: OSCURA,
  }));
}

export const franjasDeLaPlazoleta = franjas();
