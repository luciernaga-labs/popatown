/** Toma la imagen que sale al compartir el enlace y en el README. Se repite cuando el parque cambia. */
import { rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Toma } from '@popatown/core/escena';
import { tomarFotos } from './fotos.ts';

const DESTINO = fileURLToPath(new URL('../public/compartir.jpg', import.meta.url));
/** Desde el sendero, con la Catedral entera y sin letreros de locales. */
const CATEDRAL: Toma = {
  desde: [-76.6063823, 2.441757],
  altura: 2.4,
  hacia: [-76.6065261, 2.4413497],
  alturaHacia: 8,
};
/** La medida que piden WhatsApp, Facebook y X. */
const PANTALLA = {
  nombre: '1200x630',
  width: 1200,
  height: 630,
  deviceScaleFactor: 1,
  mobile: false,
};

const [ruta = ''] = await tomarFotos({ catedral: CATEDRAL }, DESTINO, [PANTALLA]);
await rename(ruta, DESTINO);
console.log(DESTINO);
