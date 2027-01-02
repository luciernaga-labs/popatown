import './otros.css';
import type { Escena } from '@popatown/core/escena';
import { leerPresentacion } from '../servidor/apodo.ts';
import { decirConmigo, decirCuantos, pedirCuantos } from './cuantos.ts';
import { crearFicha, ENTRE_MIS_SALUDOS } from './ficha.ts';
import { crear, crearBoton } from './panel.ts';
import { crearPerfil } from './perfil.ts';
import { leerGuardado } from './recuerdo.ts';
import { crearConexion } from './sala.ts';
import { crearTarjeta } from './tarjeta.ts';
import { type Cambio, crearPaso, crearTurno } from './turno.ts';

/** Milisegundos entre una mirada y otra a por dónde va uno: poco, para que los demás lo vean arrancar a tiempo. */
const MIRAR = 50;
/** Abre la ficha de quien se mira. */
const FICHA = 'KeyF';
/** Milisegundos que dura a la vista el aviso de que no se pudo entrar. */
const SE_LEE = 10_000;

type Ciudad = Pick<
  Escena,
  'dondeEsta' | 'ponerVisitante' | 'saludarVisitante' | 'atenderVisitantes'
>;

/** Muestra a las otras personas que están en la ciudad, y les cuenta por dónde va uno. Si la sala falla, no pasa nada. */
export function verOtros(escena: Ciudad, creditos: HTMLElement, vestidor: HTMLElement): void {
  const perfil = crearPerfil();
  const turno = crearTurno(perfil.oculta);
  let saludado = Number.NEGATIVE_INFINITY;
  let cerca: string | undefined;

  const aplicar = (cambios: readonly Cambio[]) => {
    for (const cambio of cambios) {
      if (cambio.tipo === 'va') {
        const { id, apodo, personaje } = cambio.persona;
        escena.ponerVisitante(id, cambio.paso, { nombre: apodo, eleccion: personaje });
      } else if (cambio.tipo === 'sale') {
        escena.ponerVisitante(cambio.id, undefined);
        if (ficha.quien?.id === cambio.id) ficha.cerrar();
      } else {
        escena.saludarVisitante(cambio.id);
      }
    }
  };
  const contar = () => {
    if (!turno.haySala) return;
    const { desde, giro, arriba, aPie } = escena.dondeEsta();
    const recado = turno.decir(aPie ? crearPaso(desde, giro, arriba) : null, performance.now());
    if (recado) conexion.mandar(recado);
  };
  const sinSala = crear('p', { id: 'sin-sala', className: 'letrero' });
  sinSala.role = 'status';
  const conCuantos = crear('p', { id: 'con-cuantos', className: 'letrero' });
  const ponerCuantos = () => {
    conCuantos.textContent = decirConmigo(turno.cuantos);
  };
  /** Una vez por cada caída, y no en cada intento. */
  let seDijo = false;
  const conexion = crearConexion({
    alOir(recado) {
      if (recado.tipo === 'estan') seDijo = false;
      aplicar(turno.oir(recado));
      ponerCuantos();
      contar();
    },
    alCaerse() {
      aplicar(turno.soltar());
      ponerCuantos();
    },
    alNoEntrar() {
      if (seDijo) return;
      seDijo = true;
      sinSala.textContent = 'Por ahora no se ve a otros: la sala está llena o sin conexión.';
      setTimeout(() => {
        sinSala.textContent = '';
      }, SE_LEE);
    },
  });

  const ficha = crearFicha({
    saludar() {
      const ahora = performance.now();
      if (ahora - saludado < ENTRE_MIS_SALUDOS) return false;
      if (!conexion.mandar(JSON.stringify({ saluda: true }))) return false;
      saludado = ahora;
      return true;
    },
    ocultar(quien) {
      perfil.ocultar(quien);
      aplicar(turno.repasar());
    },
  });
  const tarjeta = crearTarjeta(perfil, vestidor, {
    alEntrar: () => entrar(),
    alIrSolo: () => entrar(),
    alMostrar: () => aplicar(turno.repasar()),
    // Ya adentro lo dice la conexión: no hace falta preguntar, y la cuenta del sitio lo incluiría a uno.
    async contar() {
      if (perfil.presentacion && !perfil.solo) return decirConmigo(turno.cuantos);
      return decirCuantos(await pedirCuantos());
    },
  });
  const boton = crearBoton('', () => {
    invitacion.hidden = true;
    ficha.cerrar();
    if (tarjeta.elemento.hidden) tarjeta.abrir(true);
    else tarjeta.cerrar();
  });
  const invitacion = crear(
    'section',
    { className: 'panel suelto', hidden: true },
    crear('p', {}, '¿Quieres ver a quienes están caminando por aquí?'),
    crear(
      'div',
      { className: 'botones' },
      crearBoton('Ponerme un apodo', () => boton.click(), 'principal'),
      crearBoton('Ir solo', () => {
        perfil.irSolo();
        entrar();
      }),
    ),
  );
  /** Con qué personaje lo ven los demás. */
  let puesto: string | undefined;
  const entrar = () => {
    const suya = perfil.solo ? undefined : perfil.presentacion;
    const personaje = leerGuardado('personaje') ?? undefined;
    puesto = JSON.stringify(personaje);
    conexion.presentar(suya && leerPresentacion({ ...suya, personaje }));
    invitacion.hidden = true;
    boton.textContent = suya ? 'Mi apodo' : 'Ver a otros';
  };

  const nombre = crear('b');
  const aviso = crear(
    'p',
    { id: 'aviso-persona', className: 'letrero', hidden: true },
    crear('span', { className: 'con-teclas' }, crear('kbd', {}, 'F'), ' para ver a '),
    crear('span', { className: 'con-dedos' }, 'Toca a '),
    nombre,
  );
  const abrirFicha = (id: string | undefined) => {
    const quien = id === undefined ? undefined : turno.quienEs(id);
    if (!quien) return;
    // Sin soltar el ratón no se podría tocar ningún botón.
    document.exitPointerLock();
    tarjeta.cerrar();
    ficha.abrir(quien);
  };
  escena.atenderVisitantes({
    alCambiar(id) {
      cerca = id;
      nombre.textContent = (id !== undefined && turno.quienEs(id)?.apodo) || '';
      aviso.hidden = nombre.textContent === '';
    },
    alTocar: abrirFicha,
  });
  addEventListener('keydown', ({ code, repeat, ctrlKey, metaKey, altKey }) => {
    if (code !== FICHA || repeat || ctrlKey || metaKey || altKey) return;
    if (ficha.quien) ficha.cerrar();
    else abrirFicha(cerca);
  });

  creditos.prepend(boton);
  creditos.before(aviso, sinSala, conCuantos, invitacion, tarjeta.elemento, ficha.elemento);
  // El personaje viaja al entrar: si escogió otro, sale y vuelve, como al cambiar de apodo.
  vestidor.addEventListener('toggle', () => {
    const cerrado = !vestidor.matches(':popover-open');
    if (cerrado && JSON.stringify(leerGuardado('personaje') ?? undefined) !== puesto) entrar();
  });
  // En celular los créditos van arriba y ocupan de uno a tres renglones.
  new ResizeObserver(() => {
    const { bottom } = creditos.getBoundingClientRect();
    for (const elemento of [sinSala, invitacion, ficha.elemento]) {
      elemento.style.setProperty('--bajo-creditos', `${bottom}px`);
    }
  }).observe(creditos);
  setInterval(contar, MIRAR);
  entrar();
  if (perfil.presentacion || perfil.solo) return;
  // En un celular la tarjeta taparía media ciudad: primero se pregunta en dos renglones.
  if (matchMedia('(pointer: coarse)').matches) invitacion.hidden = false;
  else tarjeta.abrir(false);
}
