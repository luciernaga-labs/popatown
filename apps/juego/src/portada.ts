import { lugar } from '@popatown/popayan/lugar';
import { ESCENAS, escogerEscena } from './escenas.ts';
import { decirHora, horaLocal, leerHora } from './hora.ts';
import { guardar, leerGuardado } from './recuerdo.ts';

// Va dentro de la página y no en un archivo: así la imagen y el texto salen sin esperar al juego.
const portada = document.querySelector<HTMLElement>('#portada');
const pedido = new URLSearchParams(location.search);
const escena = escogerEscena(ESCENAS, leerGuardado('escena'), Math.random());
// Al medir no se baja la imagen: las medidas se comparan con las de antes.
if (portada && escena && !pedido.has('medir')) {
  const { archivo, color, consejo, donde } = escena;
  guardar('escena', archivo);
  portada.style.backgroundColor = color;
  document
    .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    ?.setAttribute('content', color);

  const hora = leerHora(pedido.get('hora')) ?? horaLocal(new Date(), lugar.utc);
  const textos: Readonly<Record<string, string>> = {
    lugar: escena.lugar,
    donde: `${donde}. Entras a ${decirHora(hora)}.`,
    teclas: consejo.teclas,
    dedos: consejo.dedos,
  };
  for (const renglon of portada.querySelectorAll<HTMLElement>('[data-dice]')) {
    renglon.textContent = textos[renglon.dataset['dice'] ?? ''] ?? '';
  }

  const imagen = new Image();
  imagen.alt = '';
  imagen.addEventListener('load', () => imagen.classList.add('llego'));
  imagen.src = `/carga/${archivo}-${innerWidth > innerHeight ? 'ancho' : 'alto'}.avif`;
  portada.prepend(imagen);
}
