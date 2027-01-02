import { type DeLaSala, leerRecado, type Persona } from './recado.ts';
import { aceptar, aceptarSaludo, type Cuenta, type Saludo } from './ritmo.ts';

/** Personas a la vez. */
const CUPO = 30;
/** Conexiones a la vez desde una misma red: las de un colegio o una familia, pero no toda la sala. */
const CUPO_POR_RED = 10;
/** Milisegundos para presentarse. Después, le deja el sitio a otra persona si hace falta. */
const SIN_PRESENTARSE = 10_000;

/** Va pegado a la conexión de cada quien. */
interface Quien {
  /** Milisegundos en que se conectó. */
  readonly desde: number;
  /** De qué red llegó. Solo sirve para contar, no sale de aquí y se borra cuando se va. */
  readonly red: string;
  /** Falta hasta que se presenta: nadie sabe de él, ni él de los demás. */
  readonly persona?: Persona;
  readonly cuenta?: Cuenta;
  readonly saludo?: Saludo;
}

/** Lo que se usa de un WebSocket de Cloudflare. */
export interface Conexion {
  send(texto: string): void;
  close(codigo: number, motivo: string): void;
  serializeAttachment(dato: Quien | null): void;
  deserializeAttachment(): Quien | null;
}

/** Lo que pasa en la sala. Aparte de `sala.ts`, que solo corre en Cloudflare, para probarlo en Node. */
export function crearReunion(conexiones: () => readonly Conexion[]) {
  const estan = () =>
    conexiones().flatMap((conexion) => {
      const quien = conexion.deserializeAttachment();
      return quien ? [{ conexion, quien }] : [];
    });

  /** A todos los que ya se presentaron, menos a esa persona. */
  const contar = (menos: Conexion, recado: DeLaSala) => {
    for (const { conexion, quien } of estan()) {
      if (conexion !== menos && quien.persona) decir(conexion, recado);
    }
  };
  /** Una sola vez, aunque falle y además se cierre. Ya no cuenta para el cupo, aunque su navegador no termine de irse. */
  const despedir = (suya: Conexion) => {
    const persona = suya.deserializeAttachment()?.persona;
    suya.serializeAttachment(null);
    if (persona) contar(suya, { tipo: 'sale', id: persona.id });
  };
  const sacar = (suya: Conexion, motivo: string) => {
    despedir(suya);
    suya.close(1008, motivo);
  };

  return {
    despedir,
    /** Personas que ya se presentaron. */
    cuantos: () => estan().filter(({ quien }) => quien.persona).length,
    /** Si cabe otra persona de esa red. */
    cabe(ahora: number, red: string): boolean {
      const todos = estan();
      if (todos.filter(({ quien }) => quien.red === red).length >= CUPO_POR_RED) return false;
      if (todos.length < CUPO) return true;
      const callado = todos.find(
        ({ quien }) => !quien.persona && ahora - quien.desde > SIN_PRESENTARSE,
      );
      if (callado) sacar(callado.conexion, 'No se presentó');
      return callado !== undefined;
    },
    recibir(suya: Conexion, ahora: number, red: string): void {
      suya.serializeAttachment({ desde: ahora, red });
    },
    oir(suya: Conexion, texto: unknown, ahora: number): void {
      const quien = suya.deserializeAttachment();
      // Ya se le cerró: lo que siga llegando no cuenta.
      if (!quien) return;
      const recado = leerRecado(texto);
      // Presentarse es lo primero, y una sola vez: nadie cambia de nombre a la vista de los demás.
      if (!recado || 'presenta' in recado === (quien.persona !== undefined)) {
        sacar(suya, 'No se entiende');
        return;
      }
      if ('presenta' in recado) {
        const persona = { id: crypto.randomUUID().slice(0, 8), ...recado.presenta };
        const personas = estan().flatMap(({ quien }) => quien.persona ?? []);
        suya.serializeAttachment({ ...quien, persona });
        decir(suya, { tipo: 'estan', personas });
        contar(suya, { tipo: 'llega', persona });
        return;
      }
      const id = quien.persona?.id;
      if (id === undefined) return;
      if ('saluda' in recado) {
        const { pasa, saludo, afuera } = aceptarSaludo(quien.saludo, ahora);
        suya.serializeAttachment({ ...quien, saludo });
        if (afuera) sacar(suya, 'Muy seguido');
        else if (pasa) contar(suya, { tipo: 'saluda', id });
        return;
      }
      const { pasa, cuenta, afuera } = aceptar(quien.cuenta, recado.paso, ahora);
      suya.serializeAttachment({ ...quien, cuenta });
      if (afuera) sacar(suya, 'Muy seguido');
      else if (pasa) contar(suya, { tipo: 'va', id, paso: recado.paso });
    },
  };
}

function decir(conexion: Conexion, recado: DeLaSala): void {
  try {
    conexion.send(JSON.stringify(recado));
  } catch {
    // Se fue hace un instante: ya llegará el aviso.
  }
}

/** Con IPv6, una sola casa tiene millones de direcciones: cuenta la primera mitad, que es la misma para todas. */
export const redDe = (direccion: string): string =>
  direccion.includes(':') ? direccion.split(':').slice(0, 4).join(':') : direccion;
