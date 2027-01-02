import {
  type Eleccion,
  leerEleccion,
  type Opcion,
  type Rasgo,
  type Vestuario,
} from '@popatown/core';
import type { Libre } from '@popatown/core/escena';

/** En el orden en que se escogen. */
const GRUPOS: Readonly<Record<Rasgo, string>> = {
  piel: 'Piel',
  peinado: 'Pelo',
  pelo: 'Color del pelo',
  prenda: 'Ropa de arriba',
  arriba: 'Color de arriba',
  piernas: 'Ropa de abajo',
  abajo: 'Color de abajo',
  casco: 'Casco para la moto',
};

/** Arma la lista para escoger cómo se ve quien juega, y avisa con cada cambio. */
export function ponerVestidor(
  lista: HTMLElement,
  vestuario: Vestuario,
  deAntes: unknown,
  alCambiar: (eleccion: Eleccion) => void,
): void {
  const puesta = leerEleccion(vestuario, deAntes);
  const rasgos = Object.entries(GRUPOS) as [Rasgo, string][];
  lista.replaceChildren(
    ...rasgos.map(([rasgo, titulo]) => {
      const grupo = document.createElement('fieldset');
      const nombre = document.createElement('legend');
      nombre.textContent = titulo;
      grupo.append(nombre, ...vestuario[rasgo].map((una) => crearOpcion(rasgo, una, puesta)));
      return grupo;
    }),
  );
  lista.addEventListener('change', () => {
    const marcadas = lista.querySelectorAll<HTMLInputElement>('input:checked');
    const nueva = Object.fromEntries([...marcadas].map(({ name, value }) => [name, value]));
    alCambiar(leerEleccion(vestuario, nueva));
  });
}

function crearOpcion(rasgo: Rasgo, { clave, nombre, valor }: Opcion<unknown>, puesta: Eleccion) {
  const etiqueta = document.createElement('label');
  const boton = document.createElement('input');
  Object.assign(boton, { type: 'radio', name: rasgo, value: clave });
  boton.checked = puesta[rasgo] === clave;
  etiqueta.append(boton);
  if (typeof valor === 'number') {
    etiqueta.title = nombre;
    boton.ariaLabel = nombre;
    boton.style.background = `#${valor.toString(16).padStart(6, '0')}`;
  } else etiqueta.append(nombre);
  return etiqueta;
}

interface Medidas {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * La parte más grande de la pantalla que la ventana deja libre, encima o a su derecha, para mostrar ahí al
 * personaje. Va de 0 a 1. `desde` son los puntos de arriba que ocupan los enlaces.
 */
export function parteLibre(
  ventana: Medidas,
  { ancho, alto, desde }: { readonly ancho: number; readonly alto: number; readonly desde: number },
): Libre {
  const encima = { x: 0, y: desde, ancho, alto: ventana.top - desde };
  const aLaDerecha = {
    x: ventana.right,
    y: desde,
    ancho: ancho - ventana.right,
    alto: alto - desde,
  };
  // Parado necesita más alto que ancho: cuenta el lado que lo aprieta.
  const cabe = (una: Libre) => Math.min(una.ancho * 2, una.alto);
  const { x, y, ...mide } = cabe(encima) > cabe(aLaDerecha) ? encima : aLaDerecha;
  return { x: x / ancho, y: y / alto, ancho: mide.ancho / ancho, alto: mide.alto / alto };
}
