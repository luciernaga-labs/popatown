import type { Ciudad } from '@popatown/core';
import { type CarroALaMano, crearEscena, type Palanca } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { diaLocal, horaLocal, leerDia, leerHora } from './hora.ts';
import { medir } from './medir.ts';
import { llegadaAlPuente } from './puente.ts';
import { eligio, recordar } from './recuerdo.ts';
import { ponerSonido } from './sonido.ts';
import { leerTiempos } from './tiempo.ts';

/** Segundos entre un tiempo y otro, si la dirección pide varios. */
const ENTRE_TIEMPOS = 90;

/** Antes de esta línea ya se leyeron y corrieron todos los módulos, y con ellos los datos de la ciudad. */
const evaluado = performance.now();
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
const monopatin = buscar<HTMLButtonElement>('#monopatin');
const carro = buscar<HTMLButtonElement>('#carro');
const textoDelCarro = buscar('#carro span');
const avisoDelCarro = buscar('#aviso-carro');
const companero = buscar<HTMLButtonElement>('#companero');
const sonido = buscar<HTMLButtonElement>('#sonido');
const pito = buscar<HTMLButtonElement>('#pito');
const portada = buscar('#portada');
const barra = buscar<HTMLProgressElement>('#portada progress');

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
/** Al medir siempre está seco, para que las medidas se puedan comparar. */
const [tiempo, ...siguen] = mide ? [] : leerTiempos(pedido.get('tiempo'));
const ciudad = mide ? paraMedir() : deHoy(new Date());
let conSirio = mide || !eligio('sin-sirio');
let aparecio = 0;
const escena = await crearEscena(lienzo, ciudad, {
  cronometrar: mide,
  sinCompanero: !conSirio,
  tiempo,
  alPintar: () => {
    aparecio = performance.now();
    mostrar();
  },
  alAvanzar: (parte) => {
    barra.value = parte;
  },
  alArrancar: () => {
    ayuda.hidden = true;
  },
  alMoverPalanca: dibujarPalanca,
  alMontar: (montado) => {
    monopatin.ariaPressed = String(montado);
  },
  alCambiarCarro: mostrarCarro,
}).catch((error: unknown) => {
  barra.replaceWith('No se pudo abrir la ciudad. Recarga la página o prueba en otro navegador.');
  throw error;
});
monopatin.addEventListener('click', escena.montar);
monopatin.hidden = mide;
carro.addEventListener('click', escena.usarCarro);
nombrarCompanero();
companero.hidden = mide;
companero.addEventListener('click', () => {
  conSirio = !conSirio;
  escena.acompanar(conSirio);
  nombrarCompanero();
  recordar('sin-sirio', !conSirio);
});
if (hora !== undefined && !mide) escena.fijarHora();
for (const [i, sigue] of siguen.entries()) {
  setTimeout(() => escena.ponerTiempo(sigue), i * ENTRE_TIEMPOS * 1000);
}
// Al medir no suena nada, para que las medidas se puedan comparar con las de antes.
if (!mide) ponerSonido(escena, ciudad, { sonido, pito });
if (mide) medir(escena, ciudad, lienzo, { evaluado, aparecio }, [llegadaAlPuente]);

/** Siempre la misma hora y toda la gente y los carros: así se compara con medidas viejas. */
function paraMedir(): Ciudad {
  const { afluencia: _, ...llena } = popayan;
  return llena;
}

/** Se entra al día y a la hora que son allá, o a los que pida la dirección. */
function deHoy(ahora: Date): Ciudad {
  const { luz, afluencia } = popayan;
  if (!luz) return popayan;
  const dia = leerDia(pedido.get('dia')) ?? diaLocal(ahora, luz.utc);
  return {
    ...popayan,
    luz: { ...luz, entrada: hora ?? horaLocal(ahora, luz.utc) },
    ...(afluencia && { afluencia: { ...afluencia, entrada: dia } }),
  };
}

function nombrarCompanero(): void {
  companero.textContent = conSirio ? 'Ir sin Sirio' : 'Ir con Sirio';
}

function mostrar(): void {
  portada.remove();
  ayuda.hidden = mide;
}

/** Al manejar, el monopatín va guardado: su botón le deja el sitio al de bajarse. */
function mostrarCarro(cual: CarroALaMano): void {
  if (mide) return;
  carro.hidden = cual === 'lejos';
  textoDelCarro.textContent = cual === 'manejando' ? 'Bajarse' : 'Manejar';
  monopatin.hidden = cual === 'manejando';
  pito.hidden = cual !== 'manejando';
  avisoDelCarro.hidden = cual === 'lejos';
  if (cual === 'manejando') ayuda.hidden = true;
  avisoDelCarro.dataset['carro'] = cual;
}

function dibujarPalanca(donde: Palanca | undefined): void {
  palanca.hidden = !donde;
  if (!donde) return;
  const { centro, corrida } = donde;
  palanca.style.translate = `${centro.x}px ${centro.y}px`;
  pomo.style.translate = `${corrida.x}px ${corrida.y}px`;
}
