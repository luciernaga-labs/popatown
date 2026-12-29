import { crearEscena } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { medir } from './medir.ts';

const buscar = <Elemento extends HTMLElement>(selector: string): Elemento => {
  const elemento = document.querySelector<Elemento>(selector);
  if (!elemento) throw new Error(`Falta ${selector} en index.html`);
  return elemento;
};
const lienzo = buscar<HTMLCanvasElement>('#mundo');
const creditos = buscar('#creditos');
const volver = buscar<HTMLButtonElement>('#volver');
const ayuda = buscar('#ayuda');

for (const { texto, enlace } of popayan.creditos) {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = enlace;
  creditos.append(a);
}

const mide = new URLSearchParams(location.search).has('medir');
// Con el dedo todavía no se puede caminar, y las vistas para medir parten del aire.
const aPie = !mide && !matchMedia('(pointer: coarse)').matches;
const quitarAyuda = () => {
  ayuda.hidden = true;
};
const escena = crearEscena(lienzo, popayan, aPie ? { alArrancar: quitarAyuda } : undefined);
ayuda.hidden = !aPie;
volver.hidden = aPie || mide;
volver.addEventListener('click', escena.volver);
if (mide) medir(escena, popayan, lienzo);
