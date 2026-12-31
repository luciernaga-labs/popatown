import type { Ciudad } from '../ciudad/contrato.ts';
import { crearMezclador, type Golpe, PITO, type Voz } from '../sonido/mezcla.ts';
import type { Oido, Tapado } from '../sonido/oido.ts';
import { crearBanco } from './banco.ts';

/** Lo que se le pregunta a la escena. */
export interface Escuchable {
  oir(): Oido;
  readonly tapado: Tapado;
}

export interface Audio {
  /** Sube el volumen poco a poco y empieza a preguntar qué se oye. */
  encender(): void;
  /** Se calla en un instante, sin chasquido, y deja de preguntar. */
  apagar(): void;
  /** Mantiene el pito del carro mientras se oprime. */
  pitar(suena: boolean): void;
  /** Pregunta y acomoda todo una vez. `encender` lo llama solo. */
  latir(): void;
}

export interface Ajustes {
  /** Cuántos motores suenan a la vez. */
  readonly motores: number;
  /** Fabrica cada onda al pedirla, sin otro hilo: para grabar fuera de línea. */
  readonly enElActo?: boolean;
}

/** Milisegundos entre una pregunta y otra. Entre las dos, el navegador lleva cada volumen con suavidad. */
const LATIDO = 100;
/** Segundos en que un cambio recorre dos tercios del camino. */
const SUAVE = 0.09;
/** Segundos en que sube al encender, y en que baja al apagar. */
const ENTRA = 0.7;
export const SALE = 0.04;
/** Segundos de más antes de quitar una voz que ya bajó. */
const SE_VA = SUAVE * 7;
/** Lo que suena una vez, a la vez. */
const GOLPES = 14;
/** Segundos: lo mínimo para que un golpe no llegue tarde. */
const ADELANTO = 0.02;
/** Moderado: que se pueda oír con la música de cada quien por debajo. */
const VOLUMEN = 0.55;

interface Nodos {
  readonly fuente: AudioBufferSourceNode;
  readonly brillo: BiquadFilterNode;
  readonly fuerza: GainNode;
  readonly lado: StereoPannerNode;
}

/** Hace sonar la ciudad en ese contexto. Nada se oye hasta `encender`. */
export function crearAudio(
  contexto: BaseAudioContext,
  ciudad: Ciudad,
  escena: Escuchable,
  { motores, enElActo = false }: Ajustes,
): Audio {
  const maestro = contexto.createGain();
  maestro.gain.value = 0;
  // Solo actúa si se juntan muchas cosas fuertes: así nunca satura.
  const limite = contexto.createDynamicsCompressor();
  limite.threshold.value = -10;
  limite.knee.value = 6;
  limite.ratio.value = 12;
  limite.attack.value = 0.004;
  limite.release.value = 0.2;
  maestro.connect(limite).connect(contexto.destination);

  const banco = crearBanco(contexto, ciudad, enElActo);
  const mezclador = crearMezclador(ciudad, motores);
  const voces = new Map<string, Nodos>();
  let golpes = 0;
  let pita = false;
  let antes = contexto.currentTime;
  let reloj: ReturnType<typeof setInterval> | undefined;

  const conectar = (buffer: AudioBuffer, { tono, brillo, lado }: Voz | Golpe): Nodos => {
    const nodos = {
      fuente: contexto.createBufferSource(),
      brillo: contexto.createBiquadFilter(),
      fuerza: contexto.createGain(),
      lado: contexto.createStereoPanner(),
    };
    nodos.fuente.buffer = buffer;
    nodos.fuente.playbackRate.value = tono;
    nodos.brillo.frequency.value = brillo;
    nodos.lado.pan.value = lado;
    nodos.fuente.connect(nodos.brillo).connect(nodos.fuerza).connect(nodos.lado).connect(maestro);
    return nodos;
  };
  const quitarAlTerminar = ({ fuente, lado }: Nodos, despues?: () => void) => {
    fuente.addEventListener('ended', () => {
      lado.disconnect();
      despues?.();
    });
  };

  const ponerVoz = (voz: Voz, ahora: number) => {
    let nodos = voces.get(voz.clave);
    if (!nodos) {
      const buffer = banco.pedir(voz.onda);
      if (!buffer) return;
      nodos = conectar(buffer, voz);
      nodos.fuerza.gain.value = 0;
      nodos.fuente.loop = true;
      nodos.fuente.start(ahora, voz.empieza % buffer.duration);
      quitarAlTerminar(nodos);
      voces.set(voz.clave, nodos);
    }
    nodos.fuerza.gain.setTargetAtTime(voz.fuerza, ahora, SUAVE);
    nodos.fuente.playbackRate.setTargetAtTime(voz.tono, ahora, SUAVE);
    nodos.brillo.frequency.setTargetAtTime(voz.brillo, ahora, SUAVE);
    nodos.lado.pan.setTargetAtTime(voz.lado, ahora, SUAVE);
  };
  const quitarVoz = (clave: string, ahora: number) => {
    const nodos = voces.get(clave);
    if (!nodos) return;
    voces.delete(clave);
    nodos.fuerza.gain.setTargetAtTime(0, ahora, SUAVE);
    nodos.fuente.stop(ahora + SE_VA);
  };
  const dar = (golpe: Golpe, ahora: number) => {
    const buffer = banco.pedir(golpe.onda);
    if (!buffer || golpes >= GOLPES) return;
    const nodos = conectar(buffer, golpe);
    nodos.fuerza.gain.value = golpe.fuerza;
    nodos.fuente.start(ahora + ADELANTO + golpe.en);
    golpes += 1;
    quitarAlTerminar(nodos, () => {
      golpes -= 1;
    });
  };

  const latir = () => {
    const ahora = contexto.currentTime;
    // Con el computador ocupado una pregunta puede tardar: los pasos que se perdieron no se recuperan.
    const segundos = Math.min(ahora - antes, 0.5);
    antes = ahora;
    const oido = escena.oir();
    const mezcla = mezclador.mezclar(oido, escena.tapado, segundos);
    const suenan = pita && oido.va === 'carro' ? [...mezcla.voces, PITO] : mezcla.voces;
    const siguen = new Set(suenan.map(({ clave }) => clave));
    for (const clave of voces.keys()) if (!siguen.has(clave)) quitarVoz(clave, ahora);
    for (const voz of suenan) ponerVoz(voz, ahora);
    for (const golpe of mezcla.golpes) dar(golpe, ahora);
  };

  return {
    latir,
    encender() {
      if (reloj !== undefined) return;
      antes = contexto.currentTime;
      maestro.gain.setTargetAtTime(VOLUMEN, contexto.currentTime, ENTRA);
      reloj = setInterval(latir, LATIDO);
    },
    apagar() {
      clearInterval(reloj);
      reloj = undefined;
      maestro.gain.setTargetAtTime(0, contexto.currentTime, SALE);
    },
    pitar(suena) {
      if (pita === suena) return;
      pita = suena;
      // Que responda de una, sin esperar la próxima pregunta.
      if (reloj !== undefined) latir();
    },
  };
}
