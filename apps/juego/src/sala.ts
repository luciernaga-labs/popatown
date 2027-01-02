import type { Presentacion } from '../servidor/apodo.ts';
import { type DeLaSala, type DeUno, leerDeLaSala } from '../servidor/recado.ts';
import { crearEspera } from './turno.ts';

interface Avisos {
  readonly alOir: (recado: DeLaSala) => void;
  readonly alCaerse: () => void;
  /** No hubo cómo entrar: está llena, o falló la conexión. El navegador no dice cuál. */
  readonly alNoEntrar: () => void;
}

/** La conexión con la sala. Se suelta si la pestaña queda oculta, y se vuelve a intentar si se cae. */
export function crearConexion({ alOir, alCaerse, alNoEntrar }: Avisos) {
  const esperar = crearEspera();
  const direccion = new URL('/sala', location.href);
  direccion.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  let quien: Presentacion | undefined;
  let conexion: WebSocket | undefined;
  let intento: ReturnType<typeof setTimeout> | undefined;

  const mandar = (texto: string): boolean => {
    if (conexion?.readyState !== WebSocket.OPEN) return false;
    conexion.send(texto);
    return true;
  };
  const conectar = () => {
    clearTimeout(intento);
    if (!quien || document.hidden || conexion) return;
    const presenta: DeUno = { presenta: quien };
    const suya = new WebSocket(direccion);
    conexion = suya;
    let abrio = Number.POSITIVE_INFINITY;
    suya.addEventListener('open', () => {
      abrio = performance.now();
      if (conexion === suya) mandar(JSON.stringify(presenta));
    });
    suya.addEventListener('message', ({ data }) => {
      const recado = leerDeLaSala(data);
      if (recado && conexion === suya) alOir(recado);
    });
    suya.addEventListener('close', () => {
      // Si se soltó a propósito, ya no es la de ahora.
      if (conexion !== suya) return;
      soltar();
      if (abrio === Number.POSITIVE_INFINITY) alNoEntrar();
      intento = setTimeout(conectar, esperar(performance.now() - abrio));
    });
  };
  const soltar = () => {
    clearTimeout(intento);
    const suya = conexion;
    conexion = undefined;
    suya?.close();
    alCaerse();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) soltar();
    else conectar();
  });
  return {
    mandar,
    /** Entra con ese nombre, o sale si falta. */
    presentar(nueva: Presentacion | undefined): void {
      soltar();
      quien = nueva;
      conectar();
    },
  };
}
