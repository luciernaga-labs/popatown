import { crearEscena, type Palanca } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { leerHora } from './hora.ts';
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
  a.target = '_blank';
  a.rel = 'noopener';
  creditos.append(a);
}

const pedido = new URLSearchParams(location.search);
const mide = pedido.has('medir');
const hora = leerHora(pedido.get('hora'));
ayuda.hidden = mide;
const escena = crearEscena(lienzo, popayan, {
  alArrancar: () => {
    ayuda.hidden = true;
  },
  alMoverPalanca: dibujarPalanca,
});
if (mide) medir(escena, popayan, lienzo);
else if (hora !== undefined) escena.fijarHora(hora);

function dibujarPalanca(donde: Palanca | undefined): void {
  palanca.hidden = !donde;
  if (!donde) return;
  const { centro, corrida } = donde;
  palanca.style.translate = `${centro.x}px ${centro.y}px`;
  pomo.style.translate = `${corrida.x}px ${corrida.y}px`;
}
