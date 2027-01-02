import { LARGO_DE_APODO, leerApodo, leerInstagram } from '../servidor/apodo.ts';
import { crear, crearBoton } from './panel.ts';
import type { Perfil } from './perfil.ts';

/** Lo que la persona escoge en la tarjeta. El perfil ya cambió cuando avisa. */
interface Avisos {
  readonly alEntrar: () => void;
  readonly alIrSolo: () => void;
  readonly alMostrar: () => void;
}

export interface Tarjeta {
  readonly elemento: HTMLElement;
  /** Con `tomarFoco`, el teclado queda en ella: solo si la persona la pidió. */
  abrir(tomarFoco: boolean): void;
  cerrar(): void;
}

const { minimo, maximo } = LARGO_DE_APODO;
const FALLAS = {
  apodo: `Usa un apodo de ${minimo} a ${maximo} letras o números, sin enlaces ni groserías.`,
  instagram: 'Escribe solo tu usuario de Instagram, sin enlaces, o deja el espacio vacío.',
};

/** Donde se escribe el apodo. Después sirve para cambiarlo, borrarlo, ir solo o volver a ver a quien se ocultó. */
export function crearTarjeta(perfil: Perfil, { alEntrar, alIrSolo, alMostrar }: Avisos): Tarjeta {
  const titulo = crear('h2', { id: 'titulo-tarjeta' });
  const falla = crear('p', { id: 'falla-tarjeta', className: 'falla' });
  falla.role = 'alert';
  const estado = crear('p', { className: 'estado' });
  estado.role = 'status';
  const apodo = crear('input', {
    name: 'apodo',
    autocomplete: 'off',
    spellcheck: false,
    maxLength: maximo,
    required: true,
    enterKeyHint: 'go',
  });
  const instagram = crear('input', {
    name: 'instagram',
    autocomplete: 'off',
    autocapitalize: 'none',
    spellcheck: false,
    enterKeyHint: 'go',
  });
  const aviso = crear(
    'p',
    { id: 'aviso-tarjeta', className: 'aviso' },
    'Los demás ven tu apodo, tu Instagram si lo pones y por dónde caminas en el juego, nunca tu ubicación real. No se guarda en el servidor, solo en este navegador. Si eres menor de edad, mejor no pongas tu Instagram.',
  );
  const entrar = crear('button', { type: 'submit', className: 'principal' });
  const solo = crearBoton('Seguir solo', () => {
    perfil.irSolo();
    cerrar();
    alIrSolo();
  });
  const borrar = crearBoton(
    'Borrar mis datos',
    () => {
      perfil.borrar();
      alIrSolo();
      poner();
      estado.textContent = 'Listo: aquí ya no queda nada tuyo.';
      apodo.focus();
    },
    'enlace',
  );
  const cierra = crearBoton('Cerrar', () => cerrar(), 'enlace');
  const ocultos = crear('ul');
  const conOcultos = crear(
    'div',
    { className: 'ocultos' },
    crear('h3', {}, 'Ocultaste a'),
    ocultos,
  );
  const elemento = crear(
    'form',
    { id: 'tarjeta', className: 'panel', noValidate: true, hidden: true },
    titulo,
    crear(
      'div',
      { className: 'campos' },
      crear('label', {}, 'Apodo', apodo),
      crear('label', {}, 'Instagram (opcional)', instagram),
    ),
    falla,
    aviso,
    crear('div', { className: 'botones' }, entrar, solo),
    estado,
    conOcultos,
    crear('div', { className: 'botones' }, borrar, cierra),
  );
  elemento.setAttribute('aria-labelledby', titulo.id);
  for (const campo of [apodo, instagram]) {
    campo.setAttribute('aria-describedby', `${falla.id} ${aviso.id}`);
  }

  let desde: Element | null = null;
  const fallar = (campo: HTMLInputElement | undefined, texto = '') => {
    for (const uno of [apodo, instagram]) uno.ariaInvalid = String(uno === campo);
    falla.textContent = texto;
    campo?.focus();
  };
  const ponerOcultos = () => {
    ocultos.replaceChildren(
      ...perfil.ocultos.map((quien) => {
        const mostrar = crearBoton('Mostrar', () => {
          perfil.mostrar(quien);
          ponerOcultos();
          estado.textContent = `Ya puedes ver a ${quien.apodo}.`;
          entrar.focus();
          alMostrar();
        });
        mostrar.ariaLabel = `Mostrar a ${quien.apodo}`;
        const usuario = quien.instagram ? ` (@${quien.instagram})` : '';
        return crear('li', {}, crear('span', {}, quien.apodo + usuario), mostrar);
      }),
    );
    conOcultos.hidden = perfil.ocultos.length === 0;
  };
  const poner = () => {
    const { presentacion } = perfil;
    const adentro = presentacion !== undefined && !perfil.solo;
    titulo.textContent = adentro ? 'Así te ven los demás' : '¿Cómo te llamas?';
    entrar.textContent = adentro ? 'Guardar' : 'Entrar';
    apodo.value = presentacion?.apodo ?? '';
    instagram.value = presentacion?.instagram ?? '';
    cierra.hidden = !adentro;
    borrar.hidden = !presentacion && perfil.ocultos.length === 0;
    estado.textContent = '';
    fallar(undefined);
    ponerOcultos();
  };
  const cerrar = () => {
    const tenia = elemento.contains(document.activeElement);
    elemento.hidden = true;
    if (tenia && desde instanceof HTMLElement) desde.focus();
  };

  elemento.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const suApodo = leerApodo(apodo.value);
    if (suApodo === undefined) return fallar(apodo, FALLAS.apodo);
    const escribio = instagram.value.trim() !== '';
    const suInstagram = escribio ? leerInstagram(instagram.value) : undefined;
    if (escribio && !suInstagram) return fallar(instagram, FALLAS.instagram);
    perfil.entrar({ apodo: suApodo, ...(suInstagram && { instagram: suInstagram }) });
    cerrar();
    alEntrar();
  });
  elemento.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrar();
    // El juego oye las teclas en toda la página: mientras se escribe, no le tocan.
    if (evento.target instanceof HTMLInputElement) evento.stopPropagation();
  });
  return {
    elemento,
    abrir(tomarFoco) {
      desde = tomarFoco ? document.activeElement : null;
      poner();
      elemento.hidden = false;
      if (tomarFoco) apodo.focus();
    },
    cerrar,
  };
}
