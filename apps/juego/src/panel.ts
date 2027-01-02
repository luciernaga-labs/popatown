import './panel.css';

/** Un elemento con sus propiedades y lo que lleva adentro. Los textos entran como texto, nunca como HTML. */
export function crear<Cual extends keyof HTMLElementTagNameMap>(
  cual: Cual,
  propiedades: Partial<HTMLElementTagNameMap[Cual]> = {},
  ...adentro: readonly (Node | string)[]
): HTMLElementTagNameMap[Cual] {
  const elemento = Object.assign(document.createElement(cual), propiedades);
  elemento.append(...adentro);
  return elemento;
}

export const crearBoton = (
  texto: string,
  alTocar: () => void,
  className = '',
): HTMLButtonElement => {
  const boton = crear('button', { type: 'button', className }, texto);
  boton.addEventListener('click', alTocar);
  return boton;
};
