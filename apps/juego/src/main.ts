import { crearEscena } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { medir } from './medir.ts';

const lienzo = document.querySelector<HTMLCanvasElement>('#mundo');
const creditos = document.querySelector('#creditos');
const volver = document.querySelector<HTMLButtonElement>('#volver');
if (!lienzo || !creditos || !volver) {
  throw new Error('Falta el lienzo, los créditos o el botón en index.html');
}

for (const { texto, enlace } of popayan.creditos) {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = enlace;
  creditos.append(a);
}

const escena = crearEscena(lienzo, popayan);
volver.addEventListener('click', escena.volver);

if (new URLSearchParams(location.search).has('medir')) {
  volver.hidden = true;
  medir(escena, popayan, lienzo);
}
