import { crearEscena, type Palanca } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { medir } from './medir.ts';

const buscar = <Elemento extends HTMLElement>(selector: string): Elemento => {
  const elemento = document.querySelector<Elemento>(selector);
  if (!elemento) throw new Error(`Falta ${selector} en index.html`);
  return elemento;
};
const lienzo = buscar<HTMLCanvasElement>('#mundo');
const creditos = buscar('#creditos');
const palanca = buscar('#palanca');
const pomo = buscar('#palanca span');
const ayuda = buscar('#ayuda');

for (const { texto, enlace } of popayan.creditos) {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = enlace;
  creditos.append(a);
}

const mide = new URLSearchParams(location.search).has('medir');
ayuda.hidden = mide;
const escena = crearEscena(lienzo, popayan, {
  alArrancar: () => {
    ayuda.hidden = true;
  },
  alMoverPalanca: dibujarPalanca,
});
if (mide) medir(escena, popayan, lienzo);

function dibujarPalanca(donde: Palanca | undefined): void {
  palanca.hidden = !donde;
  if (!donde) return;
  const { centro, corrida } = donde;
  palanca.style.translate = `${centro.x}px ${centro.y}px`;
  pomo.style.translate = `${corrida.x}px ${corrida.y}px`;
}
