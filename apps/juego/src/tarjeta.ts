import { LARGO_DE_APODO, leerApodo, leerInstagram } from '../servidor/apodo.ts';
import { crear, crearBoton } from './panel.ts';
import type { Perfil } from './perfil.ts';

/** Lo que la persona escoge en la tarjeta. El perfil ya cambió cuando avisa. */
interface Avisos {
  readonly alEntrar: () => void;
  readonly alIrSolo: () => void;
  readonly alMostrar: () => void;
  /** Qué decir de cuánta gente hay, o nada. */
  readonly contar: () => Promise<string>;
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

/**
 * Donde se escribe el apodo. Después sirve para cambiarlo, borrarlo, ir solo o volver a ver a quien se ocultó.
 * `vestidor` es la ventana de «Mi personaje».
 */
export function crearTarjeta(
  perfil: Perfil,
  vestidor: HTMLElement,
  { alEntrar, alIrSolo, alMostrar, contar }: Avisos,
): Tarjeta {
  const cuantos = crear('p', { className: 'cuantos' });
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
    placeholder: '@tu_usuario',
    spellcheck: false,
    enterKeyHint: 'go',
  });
  const aviso = crear(
    'p',
    { id: 'aviso-tarjeta', className: 'aviso' },
    'Los demás ven tu apodo, tu Instagram si lo pones y por dónde caminas en el juego, nunca tu ubicación real. No se guarda en el servidor, solo en este navegador. Si eres menor de edad, mejor no pongas tu Instagram.',
  );
  const entrar = crear('button', { type: 'submit', className: 'principal entrar' });
  const solo = crearBoton(
    'Ir solo',
    () => {
      perfil.irSolo();
      cerrar();
      alIrSolo();
    },
    'enlace',
  );
  // La tarjeta se esconde mientras tanto, y sigue ahí al volver con lo que ya se había escrito.
  const personaje = crear(
    'button',
    { type: 'button', className: 'enlace', popoverTargetElement: vestidor },
    'Mi personaje',
  );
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
    cuantos,
    titulo,
    crear(
      'div',
      { className: 'campos' },
      crear('label', {}, 'Apodo', apodo),
      crear('label', {}, 'Instagram, opcional', instagram),
    ),
    falla,
    entrar,
    crear('div', { className: 'enlaces' }, solo, personaje),
    aviso,
    conOcultos,
    estado,
    crear('div', { className: 'enlaces' }, borrar, cierra),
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
    titulo.textContent = adentro ? 'Así te ven los demás' : '¿Quién\neres?';
    entrar.textContent = adentro ? 'Guardar' : 'Entrar';
    apodo.value = presentacion?.apodo ?? '';
    instagram.value = presentacion?.instagram ?? '';
    cierra.hidden = !adentro;
    borrar.hidden = !presentacion && perfil.ocultos.length === 0;
    estado.textContent = '';
    fallar(undefined);
    ponerOcultos();
  };
  /** El teclado del celular tapa la página sin achicarla: la tarjeta se queda con lo que sí se ve. */
  const acomodar = ({ height, offsetTop }: VisualViewport) => {
    elemento.style.setProperty('--alto', `${height}px`);
    elemento.style.setProperty('--desde', `${offsetTop}px`);
  };
  const aLaVista = window.visualViewport;
  aLaVista?.addEventListener('scroll', () => acomodar(aLaVista));
  aLaVista?.addEventListener('resize', () => {
    acomodar(aLaVista);
    const escribe = document.activeElement;
    if (elemento.hidden || !(escribe instanceof HTMLInputElement) || !elemento.contains(escribe)) {
      return;
    }
    entrar.scrollIntoView({ block: 'nearest' });
    escribe.scrollIntoView({ block: 'nearest' });
  });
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
      cuantos.textContent = '';
      contar().then((texto) => {
        cuantos.textContent = texto;
      });
      elemento.hidden = false;
      if (tomarFoco) apodo.focus();
    },
    cerrar,
  };
}
