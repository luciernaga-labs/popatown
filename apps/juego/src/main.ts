import { crearEscena } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';

const lienzo = document.querySelector<HTMLCanvasElement>('#mundo');
const creditos = document.querySelector('#creditos');
if (!lienzo || !creditos) throw new Error('Falta el lienzo o los créditos en index.html');

for (const { texto, enlace } of popayan.creditos) {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = enlace;
  creditos.append(a);
}

crearEscena(lienzo, popayan);
