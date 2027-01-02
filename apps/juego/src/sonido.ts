import type { Ciudad } from '@popatown/core';
import type { Audio } from '@popatown/core/audio';
import type { Escena } from '@popatown/core/escena';
import { eligio, recordar } from './recuerdo.ts';

declare global {
  interface Navigator {
    /** Solo en Safari. */
    readonly audioSession?: { type: string };
  }
}

/** Cuántos motores se oyen a la vez con dedos, en un celular, y en un computador. */
const MOTORES = { conDedos: 4, conRaton: 6 } as const;
/** Milisegundos para que alcance a callarse antes de detenerlo: cortado de golpe chasquea. */
const CALLARSE = 250;
/** El navegador solo deja sonar después de uno de estos. Un iPhone cuenta el dedo al levantarlo. */
const GESTOS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

interface Botones {
  readonly sonido: HTMLButtonElement;
  readonly pito: HTMLButtonElement;
}

/** Le pone sonido a la ciudad. Se llama cuando ya se ve: hasta entonces no se descarga ni se fabrica nada. */
export function ponerSonido(escena: Escena, ciudad: Ciudad, { sonido, pito }: Botones): void {
  let silencio = eligio('en-silencio');
  let contexto: AudioContext | undefined;
  let cargado: Promise<Audio> | undefined;
  let audio: Audio | undefined;

  const debeSonar = () => !silencio && !document.hidden;

  const abrir = (): AudioContext => {
    // Así se mezcla con la música que la persona ya traía, y en un iPhone respeta el botón de silencio.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    return new AudioContext({ latencyHint: 'balanced' });
  };
  const cargar = async (donde: AudioContext): Promise<Audio> => {
    const { crearAudio } = await import('@popatown/core/audio');
    const conDedos = matchMedia('(pointer: coarse)').matches;
    return crearAudio(donde, ciudad, escena, {
      motores: conDedos ? MOTORES.conDedos : MOTORES.conRaton,
    });
  };

  /** Hay que llamarla dentro de un gesto, al menos la primera vez. */
  const sonar = async () => {
    if (!debeSonar()) return;
    contexto ??= abrir();
    const despierto = contexto.state === 'running' ? undefined : contexto.resume();
    cargado ??= cargar(contexto);
    // Si se cayó la red, queda para el próximo gesto.
    audio = await cargado.catch(() => {
      cargado = undefined;
      return undefined;
    });
    await despierto;
    // Mientras cargaba pudo cambiar de opinión o de pestaña.
    if (debeSonar()) audio?.encender();
  };
  const callar = () => {
    audio?.pitar(false);
    audio?.apagar();
    setTimeout(() => {
      if (!debeSonar()) void contexto?.suspend();
    }, CALLARSE);
  };
  const acomodar = () => {
    if (!debeSonar()) callar();
    // Sin un gesto todavía, el navegador no deja: queda para el primero.
    else if (contexto) void sonar();
  };

  const mostrar = () => {
    sonido.ariaPressed = String(!silencio);
    sonido.title = `${silencio ? 'Poner' : 'Quitar'} el sonido (M)`;
  };
  const cambiar = () => {
    silencio = !silencio;
    recordar('en-silencio', silencio);
    mostrar();
    if (silencio) callar();
    else void sonar();
  };

  sonido.addEventListener('click', cambiar);
  mostrar();
  sonido.hidden = false;

  // Siguen puestos: una llamada también detiene el sonido, y en un iPhone solo vuelve con otro gesto.
  for (const gesto of GESTOS) {
    addEventListener(
      gesto,
      () => {
        if (!audio || contexto?.state !== 'running') void sonar();
      },
      { passive: true },
    );
  }
  document.addEventListener('visibilitychange', acomodar);
  addEventListener('pagehide', callar);
  addEventListener('pageshow', acomodar);

  const pitar = (suena: boolean) => () => audio?.pitar(suena);
  addEventListener('keydown', ({ code, repeat, ctrlKey, metaKey, altKey }) => {
    if (repeat || ctrlKey || metaKey || altKey) return;
    if (code === 'KeyM') cambiar();
    if (code === 'KeyH') audio?.pitar(true);
  });
  addEventListener('keyup', ({ code }) => {
    if (code === 'KeyH') audio?.pitar(false);
  });
  addEventListener('blur', pitar(false));
  pito.addEventListener('pointerdown', pitar(true));
  for (const suelta of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
    pito.addEventListener(suelta, pitar(false));
  }
}
