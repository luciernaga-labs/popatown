import { ENTRE_SALUDOS, type Persona } from '../servidor/recado.ts';
import { crear, crearBoton } from './panel.ts';

interface Avisos {
  /** Dice si se pudo saludar. */
  readonly saludar: () => boolean;
  readonly ocultar: (quien: Persona) => void;
}

/** La sala cuenta desde que le llega: un poco más aquí, para que no lo rechace por lo que tardó el anterior. */
export const ENTRE_MIS_SALUDOS = ENTRE_SALUDOS + 300;

/** Siempre lleva a Instagram: el usuario solo trae letras, números, puntos y rayas bajas. */
export const perfilEnInstagram = (usuario: string) =>
  `https://www.instagram.com/${encodeURIComponent(usuario)}/`;

/** Lo que se sabe de alguien y lo que se puede hacer con él. */
export function crearFicha({ saludar, ocultar }: Avisos) {
  const titulo = crear('h2', { id: 'titulo-ficha' });
  const usuario = crear('p');
  const ver = crear('a', { className: 'boton', target: '_blank', rel: 'noopener noreferrer' });
  ver.textContent = 'Ver perfil';
  const estado = crear('p', { className: 'estado' });
  estado.role = 'status';
  let quien: Persona | undefined;

  const saluda = crearBoton(
    'Saludar',
    () => {
      estado.textContent = saludar()
        ? `Saludaste a ${quien?.apodo}.`
        : 'Espera un momento para volver a saludar.';
    },
    'principal',
  );
  const oculta = crearBoton('Ocultar', () => {
    if (quien) ocultar(quien);
    cerrar();
  });
  const elemento = crear(
    'section',
    { id: 'ficha', className: 'panel suelto', hidden: true },
    titulo,
    usuario,
    crear('div', { className: 'botones' }, saluda, ver, oculta),
    estado,
    crearBoton('Cerrar', () => cerrar(), 'enlace'),
  );
  elemento.setAttribute('aria-labelledby', titulo.id);
  elemento.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') cerrar();
  });

  const cerrar = () => {
    elemento.hidden = true;
    quien = undefined;
  };
  return {
    elemento,
    cerrar,
    get quien() {
      return quien;
    },
    abrir(persona: Persona): void {
      quien = persona;
      const { apodo, instagram } = persona;
      titulo.textContent = apodo;
      usuario.textContent = instagram ? `Dice ser @${instagram}` : '';
      usuario.hidden = ver.hidden = !instagram;
      if (instagram) ver.href = perfilEnInstagram(instagram);
      else ver.removeAttribute('href');
      estado.textContent = '';
      elemento.hidden = false;
      saluda.focus();
    },
  };
}
