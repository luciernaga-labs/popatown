import { type CarroALaMano, crearEscena, type Palanca } from '@popatown/core/escena';
import { popayan } from '@popatown/popayan';
import { horaLocal, leerHora } from './hora.ts';
import { medir } from './medir.ts';
import { llegadaAlPuente } from './puente.ts';
import { recordarSinSirio, vaSinSirio } from './sirio.ts';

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
const { luz } = popayan;
// Se entra a la hora que es allá. Las medidas usan siempre la misma, para poder compararlas.
const ciudad =
  luz && !mide ? { ...popayan, luz: { ...luz, entrada: horaLocal(new Date(), luz.utc) } } : popayan;
let conSirio = mide || !vaSinSirio();
let aparecio = 0;
const escena = await crearEscena(lienzo, ciudad, {
  cronometrar: mide,
  sinCompanero: !conSirio,
  alPintar: () => {
    aparecio = performance.now();
    // Con `?hora` se alcanzaría a ver la ciudad a otra hora.
    if (hora === undefined || mide) mostrar();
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
  recordarSinSirio(!conSirio);
});
if (hora !== undefined && !mide) {
  escena.fijarHora(hora);
  mostrar();
}
if (mide) medir(escena, popayan, lienzo, { evaluado, aparecio }, [llegadaAlPuente]);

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
