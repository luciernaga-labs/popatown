import { type Ciudad, crearCalendario, leerEleccion } from '@popatown/core';
import {
  adelantarEscena,
  crearEscena,
  type Palanca,
  type VehiculoALaMano,
} from '@popatown/core/escena';
import { muestra } from '@popatown/popayan/muestra';
import type { Clima } from '../servidor/clima.ts';
import { escribirAqui, leerAqui } from './aqui.ts';
import { CREDITOS_DEL_CLIMA, seguirClima } from './clima.ts';
import { fechaLocal, horaLocal, leerFecha, leerHora } from './hora.ts';
import { crearLetrero } from './lugar.ts';
import { medir } from './medir.ts';
import { parteLibre, ponerVestidor } from './personaje.ts';
import { llegadaAlPuente } from './puente.ts';
import { eligio, guardar, leerGuardado, recordar } from './recuerdo.ts';
import { ponerSonido } from './sonido.ts';
import { leerTiempos, SECO } from './tiempo.ts';

/** Lo pone `vite.config.ts` al compilar. */
declare const HAY_OTROS: boolean;

/** Con qué vista se entra a pie la primera vez: `true` es desde los ojos, y `false`, desde atrás. */
const A_PIE_DESDE_LOS_OJOS = false;

/** Segundos entre un tiempo y otro, si la dirección pide varios. */
const ENTRE_TIEMPOS = 90;

const buscar = <Elemento extends HTMLElement>(selector: string): Elemento => {
  const elemento = document.querySelector<Elemento>(selector);
  if (!elemento) throw new Error(`Falta ${selector} en index.html`);
  return elemento;
};
const lienzo = buscar<HTMLCanvasElement>('#mundo');
const creditos = buscar('#creditos');
const avisos = buscar('#avisos');
const palanca = buscar('#palanca');
const pomo = buscar('#palanca span');
const ayuda = buscar('#ayuda');
const avisoDeVehiculo = buscar('#aviso-vehiculo');
const companero = buscar<HTMLButtonElement>('#companero');
const miPersonaje = buscar<HTMLButtonElement>('#mi-personaje');
const sinLluvia = buscar<HTMLButtonElement>('#sin-lluvia');
const creditoDelClima = buscar<HTMLAnchorElement>('#credito-clima');
const sonido = buscar<HTMLButtonElement>('#sonido');
const pito = buscar<HTMLButtonElement>('#pito');
const letrero = buscar('#lugar');
const compartir = buscar<HTMLButtonElement>('#compartir');
const comoQuedo = buscar('#como-quedo');
const portada = buscar('#portada');
const barra = buscar<HTMLProgressElement>('#portada progress');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const pedido = new URLSearchParams(location.search);
const mide = pedido.has('medir');
/** La ciudad es más de la mitad de la descarga: mientras baja, se adelanta lo que no depende de ella. */
const bajando = bajarCiudad().catch(noAbrio);
const ahora = new Date();
const adelanto = adelantar();
const { popayan, entradas } = await bajando;
/** Antes de esta línea ya se leyeron y corrieron todos los módulos, y con ellos los datos de la ciudad. */
const evaluado = performance.now();

for (const { texto, enlace, aviso = texto, siempreALaVista = false } of popayan.creditos) {
  const corto = enlazar(texto, enlace);
  corto.classList.toggle('si-cabe', !siempreALaVista);
  creditos.append(corto);
  anotar(aviso, enlace);
}
for (const { aviso, enlace } of Object.values(CREDITOS_DEL_CLIMA)) anotar(aviso, enlace);

const hora = leerHora(pedido.get('hora'));
const llegada = mide ? undefined : leerAqui(pedido.get('aqui'));
/** Al medir siempre está seco, para que las medidas se puedan comparar. */
const [pedidoAMano, ...siguen] = mide ? [] : leerTiempos(pedido.get('tiempo'));
/** Se entra en seco y sin esperar: el clima de ahora llega después, y el cielo cambia de a poco. */
const tiempo = mide ? undefined : (pedidoAMano ?? SECO);
const ciudad = mide ? paraMedir() : deHoy(ahora);
let conSirio = mide || !eligio('sin-sirio');
let aparecio = 0;
const lugar = mide ? undefined : crearLetrero(mostrarLugar);
const vestuario = ciudad.gente?.propio;
const guardado = leerGuardado('personaje');
const escena = await crearEscena(lienzo, ciudad, {
  adelanto,
  cronometrar: mide,
  sombraQueAcompana: pedido.has('sombra'),
  sinCompanero: !conSirio,
  desdeLosOjos: {
    pie: eligio('otra-vista-a-pie') !== A_PIE_DESDE_LOS_OJOS,
    moto: eligio('moto-desde-los-ojos'),
  },
  alCambiarVista: ({ pie, moto }) => {
    recordar('otra-vista-a-pie', pie !== A_PIE_DESDE_LOS_OJOS);
    recordar('moto-desde-los-ojos', moto);
  },
  ...(vestuario && { eleccion: leerEleccion(vestuario, guardado) }),
  tiempo,
  llegada,
  alPintar: () => {
    aparecio = performance.now();
    mostrar();
  },
  alAvanzar: (parte) => {
    barra.value = parte;
  },
  alArrancar: () => {
    ayuda.hidden = true;
    lugar?.empezar();
  },
  alMoverPalanca: dibujarPalanca,
  alCambiarVehiculo: mostrarVehiculo,
  ...(lugar && { alCambiarLugar: lugar.llegar }),
}).catch(noAbrio);
if (vestuario && !mide) {
  miPersonaje.hidden = false;
  ponerVestidor(buscar('#vestidor'), vestuario, guardado, (eleccion) => {
    escena.vestir(eleccion);
    guardar('personaje', eleccion);
  });
  const ventana = buscar('#personaje');
  const mostrarse = () => {
    const abierta = ventana.matches(':popover-open');
    const { innerWidth: ancho, innerHeight: alto } = window;
    const desde = finDeLosEnlaces();
    escena.mostrarPropio(
      abierta ? parteLibre(ventana.getBoundingClientRect(), { ancho, alto, desde }) : undefined,
    );
  };
  ventana.addEventListener('toggle', mostrarse);
  addEventListener('resize', mostrarse);
}
nombrarCompanero();
companero.hidden = mide;
companero.addEventListener('click', () => {
  conSirio = !conSirio;
  escena.acompanar(conSirio);
  nombrarCompanero();
  recordar('sin-sirio', !conSirio);
});
// Quien abre un enlace de «Estoy aquí» sigue la tarde desde ahí; quien pide una hora a mano la quiere quieta.
if (hora !== undefined && !mide && !llegada) escena.fijarHora();
compartir.addEventListener('click', compartirAqui);
compartir.disabled = false;
for (const [i, sigue] of siguen.entries()) {
  setTimeout(() => escena.ponerTiempo(sigue), i * ENTRE_TIEMPOS * 1000);
}
if (!mide && !pedidoAMano) ponerClima();
// Al medir no suena nada, para que las medidas se puedan comparar con las de antes.
if (!mide) ponerSonido(escena, ciudad, { sonido, pito });
if (HAY_OTROS && !mide) {
  import('./otros.ts').then(
    ({ verOtros }) => verOtros(escena, creditos, buscar('#personaje')),
    () => undefined,
  );
}
if (mide) medir(escena, ciudad, lienzo, { evaluado, aparecio }, [llegadaAlPuente]);

/**
 * Los carros y las casas corren apenas llegan, sin esperar al resto. Son parte de la ciudad: si alguno falla, ella
 * también. `vite.config.ts` los pide en este mismo orden.
 */
async function bajarCiudad() {
  const [, , ciudad] = await Promise.all([
    import('@popatown/popayan/vehiculos'),
    import('@popatown/popayan/casas-y-calles'),
    import('./ciudad.ts'),
  ]);
  return ciudad;
}

/** Sin tarjeta gráfica falla aquí, antes que `crearEscena`: el aviso es el mismo. */
function adelantar() {
  const fecha = mide ? {} : { fecha: fechaLocal(ahora, muestra.luz.utc) };
  try {
    return adelantarEscena(lienzo, { ...muestra, ...fecha }, !mide);
  } catch (error) {
    return noAbrio(error);
  }
}

function noAbrio(error: unknown): never {
  portada.classList.add('fallo');
  buscar('#portada .barra').replaceWith(
    'No se pudo abrir la ciudad. Recarga la página o prueba en otro navegador.',
  );
  throw error;
}

/** Muestra el clima que hace ahora en la ciudad, aunque el reloj del juego vaya en otra hora. */
function ponerClima(): void {
  let seco = eligio('sin-lluvia');
  let clima: Clima | undefined;
  const mostrarClima = () => {
    if (!clima) return;
    const llueve = clima.lluvia > 0;
    escena.ponerTiempo(llueve && seco ? SECO : clima);
    sinLluvia.hidden = !llueve;
    sinLluvia.textContent = `${seco ? 'Poner' : 'Quitar'} la lluvia`;
    creditoDelClima.hidden = clima.de === 'nadie';
    if (clima.de === 'nadie') return;
    const { texto, enlace } = CREDITOS_DEL_CLIMA[clima.de];
    creditoDelClima.textContent = texto;
    creditoDelClima.href = enlace;
  };
  sinLluvia.addEventListener('click', () => {
    seco = !seco;
    recordar('sin-lluvia', seco);
    mostrarClima();
  });
  seguirClima((nuevo) => {
    clima = nuevo;
    mostrarClima();
  });
}

function mostrarLugar(texto: string | undefined): void {
  // Al irse no se borra: un lector de pantalla todavía puede estar leyéndolo.
  if (texto !== undefined) letrero.textContent = texto;
  letrero.style.setProperty('--debajo-de', `${finDeLosEnlaces()}px`);
  letrero.classList.toggle('se-ve', texto !== undefined);
}

/** En celular los créditos van arriba y ocupan uno o dos renglones. */
function finDeLosEnlaces(): number {
  return matchMedia('(pointer: coarse)').matches ? creditos.getBoundingClientRect().bottom : 0;
}

/** Con dedos abre el menú de compartir del celular; si no hay, copia. Si tampoco se puede, deja el enlace a la vista. */
async function compartirAqui(): Promise<void> {
  const url = escribirAqui(location.origin, escena.dondeEsta());
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try {
      await navigator.share({ title: 'Popatown', url });
      return;
    } catch (error) {
      // Cerró el menú sin escoger a nadie.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    comoQuedo.textContent = 'Enlace copiado. Abre en este sitio, mirando igual y a esta hora.';
  } catch {
    comoQuedo.replaceChildren('No se pudo copiar. El enlace es: ', enlazar(url, url));
  }
}

function anotar(aviso: string, enlace: string): void {
  const renglon = document.createElement('li');
  renglon.append(enlazar(aviso, enlace));
  avisos.append(renglon);
}

function enlazar(texto: string, enlace: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = enlace;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

/** Siempre la misma hora y toda la gente y los carros: así se compara con medidas viejas. */
function paraMedir(): Ciudad {
  const { afluencia: _, ...llena } = popayan;
  return llena;
}

/**
 * Se entra al día y a la hora que son allá, o a los que pida la dirección, y por cualquiera de las entradas. El sitio que
 * pida un enlace de «Estoy aquí» manda sobre ella.
 */
function deHoy(ahora: Date): Ciudad {
  const { luz, festivos } = popayan;
  const entrada = entradas[Math.floor(Math.random() * entradas.length)];
  const llega = { ...popayan, ...(popayan.paseo && { paseo: { ...popayan.paseo, ...entrada } }) };
  if (!luz) return llega;
  const hoy = fechaLocal(ahora, luz.utc);
  return {
    ...llega,
    luz: { ...luz, entrada: hora ?? horaLocal(ahora, luz.utc) },
    fecha: leerFecha(pedido.get('dia'), hoy, crearCalendario(festivos)) ?? hoy,
  };
}

function nombrarCompanero(): void {
  companero.textContent = `Ir ${conSirio ? 'sin' : 'con'} Sirio`;
}

function mostrar(): void {
  // Al medir se quita de una vez: desvanecerla le costaría a la tarjeta gráfica justo lo que se mide.
  if (mide || quieto.matches) portada.remove();
  else {
    portada.classList.add('se-va');
    portada.addEventListener('animationend', ({ target }) => {
      if (target === portada) portada.remove();
    });
  }
  ayuda.hidden = mide;
}

/** Dice cómo subirse a lo que quedó a la mano, y cómo bajarse. Un monopatín no tiene pito. */
function mostrarVehiculo(cual: VehiculoALaMano | undefined): void {
  if (mide) return;
  avisoDeVehiculo.hidden = !cual;
  pito.hidden = !cual?.encima || cual.clase === 'monopatin';
  if (!cual) return;
  if (cual.encima) ayuda.hidden = true;
  const vista = cual.desdeLosOjos ? 'ojos' : 'encima';
  const estado = `${cual.clase}-${cual.encima ? vista : 'cerca'}`;
  avisoDeVehiculo.classList.toggle('encima', cual.encima);
  avisoDeVehiculo.classList.toggle('en-manubrio', cual.desdeLosOjos);
  for (const texto of avisoDeVehiculo.querySelectorAll<HTMLElement>('[data-para]')) {
    texto.hidden = !texto.dataset['para']?.split(' ').includes(estado);
  }
}

function dibujarPalanca(donde: Palanca | undefined): void {
  palanca.hidden = !donde;
  if (!donde) return;
  const { centro, corrida } = donde;
  palanca.style.translate = `${centro.x}px ${centro.y}px`;
  pomo.style.translate = `${corrida.x}px ${corrida.y}px`;
}
